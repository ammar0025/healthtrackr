const express = require('express');
const { body, validationResult } = require('express-validator');
const Metric = require('../models/Metric');
const Goal = require('../models/Goal');
const { protect } = require('../middleware/auth');
const { getRedisClient } = require('../config/database');

const router = express.Router();

// @route   GET /api/metrics/daily
// @desc    Get daily metrics
// @access  Private
router.get('/daily', protect, async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    const cacheKey = `metrics:${req.user._id}:${targetDate.toISOString()}`;
    const redisClient = getRedisClient();

    // Try cache first
    if (redisClient) {
      try {
        const cached = await redisClient.get(cacheKey);
        if (cached) {
          return res.json(JSON.parse(cached));
        }
      } catch (error) {
        console.error('Redis cache error:', error);
      }
    }

    let metric = await Metric.findOne({
      user: req.user._id,
      date: {
        $gte: new Date(targetDate),
        $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000),
      },
    });

    if (!metric) {
      metric = await Metric.create({
        user: req.user._id,
        date: targetDate,
      });
    }

    const result = {
      success: true,
      metric: {
        id: metric._id,
        date: metric.date,
        steps: metric.steps,
        caloriesConsumed: metric.caloriesConsumed,
        caloriesBurned: metric.caloriesBurned,
        waterIntake: metric.waterIntake,
        sleepHours: metric.sleepHours,
        workouts: metric.workouts,
      },
    };

    // Cache result
    if (redisClient) {
      try {
        await redisClient.setEx(cacheKey, 300, JSON.stringify(result)); // 5 min cache
      } catch (error) {
        console.error('Redis cache error:', error);
      }
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/metrics
// @desc    Create or update daily metrics
// @access  Private
router.post('/', protect, [
  body('date').optional().isISO8601(),
  body('steps').optional().isInt({ min: 0 }),
  body('caloriesConsumed').optional().isFloat({ min: 0 }),
  body('caloriesBurned').optional().isFloat({ min: 0 }),
  body('waterIntake').optional().isFloat({ min: 0 }),
  body('sleepHours').optional().isFloat({ min: 0, max: 24 }),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { date, steps, caloriesConsumed, caloriesBurned, waterIntake, sleepHours } = req.body;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    let metric = await Metric.findOne({
      user: req.user._id,
      date: {
        $gte: new Date(targetDate),
        $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000),
      },
    });

    const updateData = {};
    if (steps !== undefined) updateData.steps = steps;
    if (caloriesConsumed !== undefined) updateData.caloriesConsumed = caloriesConsumed;
    if (caloriesBurned !== undefined) updateData.caloriesBurned = caloriesBurned;
    if (waterIntake !== undefined) updateData.waterIntake = waterIntake;
    if (sleepHours !== undefined) updateData.sleepHours = sleepHours;

    if (metric) {
      Object.assign(metric, updateData);
      await metric.save();
    } else {
      metric = await Metric.create({
        user: req.user._id,
        date: targetDate,
        ...updateData,
      });
    }

    // Check goals and emit notifications
    await checkGoalsAndNotify(req.user._id, metric, req.app.get('io'));

    // Clear cache
    const redisClient = getRedisClient();
    if (redisClient) {
      const cacheKey = `metrics:${req.user._id}:${targetDate.toISOString()}`;
      await redisClient.del(cacheKey);
    }

    res.json({
      success: true,
      metric: {
        id: metric._id,
        date: metric.date,
        steps: metric.steps,
        caloriesConsumed: metric.caloriesConsumed,
        caloriesBurned: metric.caloriesBurned,
        waterIntake: metric.waterIntake,
        sleepHours: metric.sleepHours,
        workouts: metric.workouts,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/metrics/workout
// @desc    Add workout to daily metrics
// @access  Private
router.post('/workout', protect, [
  body('date').optional().isISO8601(),
  body('type').isIn(['cardio', 'strength', 'yoga', 'running', 'cycling', 'swimming', 'other']),
  body('duration').isInt({ min: 0 }),
  body('caloriesBurned').optional().isFloat({ min: 0 }),
  body('notes').optional().trim(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { date, type, duration, caloriesBurned, notes } = req.body;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    let metric = await Metric.findOne({
      user: req.user._id,
      date: {
        $gte: new Date(targetDate),
        $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000),
      },
    });

    if (!metric) {
      metric = await Metric.create({
        user: req.user._id,
        date: targetDate,
      });
    }

    const workout = {
      type,
      duration,
      caloriesBurned: caloriesBurned || 0,
      notes: notes || '',
    };

    metric.workouts.push(workout);
    metric.caloriesBurned += workout.caloriesBurned;
    await metric.save();

    // Check goals
    await checkGoalsAndNotify(req.user._id, metric, req.app.get('io'));

    res.json({
      success: true,
      workout: metric.workouts[metric.workouts.length - 1],
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/metrics/:id
// @desc    Update metric
// @access  Private
router.put('/:id', protect, async (req, res, next) => {
  try {
    const metric = await Metric.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!metric) {
      return res.status(404).json({ message: 'Metric not found' });
    }

    const allowedFields = ['steps', 'caloriesConsumed', 'caloriesBurned', 'waterIntake', 'sleepHours'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        metric[field] = req.body[field];
      }
    });

    await metric.save();

    // Clear cache
    const redisClient = getRedisClient();
    if (redisClient) {
      const cacheKey = `metrics:${req.user._id}:${metric.date.toISOString()}`;
      await redisClient.del(cacheKey);
    }

    res.json({
      success: true,
      metric,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/metrics/:id
// @desc    Delete metric
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const metric = await Metric.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!metric) {
      return res.status(404).json({ message: 'Metric not found' });
    }

    await metric.deleteOne();

    res.json({ success: true, message: 'Metric deleted' });
  } catch (error) {
    next(error);
  }
});

// Helper function to check goals and notify
async function checkGoalsAndNotify(userId, metric, io) {
  try {
    const goals = await Goal.find({ user: userId, isActive: true });

    for (const goal of goals) {
      let currentValue = 0;
      let achieved = false;

      switch (goal.type) {
        case 'steps':
          currentValue = metric.steps;
          break;
        case 'calories':
          currentValue = metric.caloriesConsumed;
          break;
        case 'water':
          currentValue = metric.waterIntake;
          break;
        case 'sleep':
          currentValue = metric.sleepHours;
          break;
        case 'workouts':
          currentValue = metric.workouts.length;
          break;
      }

      if (currentValue >= goal.target && !goal.achieved) {
        goal.achieved = true;
        goal.achievedAt = new Date();
        await goal.save();

        if (io) {
          io.to(`user-${userId}`).emit('goal-achieved', {
            goalId: goal._id,
            type: goal.type,
            target: goal.target,
            currentValue,
          });
        }
      }
    }
  } catch (error) {
    console.error('Error checking goals:', error);
  }
}

module.exports = router;

