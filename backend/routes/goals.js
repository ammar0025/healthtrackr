const express = require('express');
const { body, validationResult } = require('express-validator');
const Goal = require('../models/Goal');
const Metric = require('../models/Metric');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/goals
// @desc    Get user goals
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const { active } = req.query;
    const query = { user: req.user._id };
    
    if (active !== undefined) {
      query.isActive = active === 'true';
    }

    const goals = await Goal.find(query).sort({ createdAt: -1 });
    res.json({ success: true, goals });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/goals
// @desc    Create a new goal
// @access  Private
router.post('/', protect, [
  body('type').isIn(['steps', 'calories', 'water', 'sleep', 'workouts']),
  body('target').isFloat({ min: 0 }),
  body('period').optional().isIn(['daily', 'weekly', 'monthly']),
  body('startDate').optional().isISO8601(),
  body('endDate').optional().isISO8601(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, target, period, startDate, endDate } = req.body;

    const goal = await Goal.create({
      user: req.user._id,
      type,
      target,
      period: period || 'daily',
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : null,
    });

    res.status(201).json({
      success: true,
      goal,
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/goals/:id
// @desc    Update goal
// @access  Private
router.put('/:id', protect, [
  body('target').optional().isFloat({ min: 0 }),
  body('isActive').optional().isBoolean(),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const goal = await Goal.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (req.body.target !== undefined) goal.target = req.body.target;
    if (req.body.isActive !== undefined) goal.isActive = req.body.isActive;
    if (req.body.endDate !== undefined) goal.endDate = req.body.endDate ? new Date(req.body.endDate) : null;

    await goal.save();

    res.json({
      success: true,
      goal,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/goals/progress
// @desc    Get goal progress
// @access  Private
router.get('/progress', protect, async (req, res, next) => {
  try {
    const goals = await Goal.find({ user: req.user._id, isActive: true });
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const metric = await Metric.findOne({
      user: req.user._id,
      date: {
        $gte: today,
        $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
      },
    });

    const progress = goals.map(goal => {
      let currentValue = 0;

      if (metric) {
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
      }

      const progressPercentage = goal.target > 0 
        ? Math.min((currentValue / goal.target) * 100, 100)
        : 0;

      return {
        goalId: goal._id,
        type: goal.type,
        target: goal.target,
        currentValue,
        progressPercentage: Math.round(progressPercentage),
        achieved: goal.achieved,
      };
    });

    res.json({
      success: true,
      progress,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/goals/:id
// @desc    Delete goal
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const goal = await Goal.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    await goal.deleteOne();

    res.json({ success: true, message: 'Goal deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

