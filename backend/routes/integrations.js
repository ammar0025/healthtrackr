const express = require('express');
const IntegrationService = require('../services/integrationService');
const User = require('../models/User');
const Metric = require('../models/Metric');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/integrations/nutritionix/search
// @desc    Search for food/nutrition data
// @access  Private
router.get('/nutritionix/search', protect, async (req, res, next) => {
  try {
    const { food } = req.query;
    if (!food) {
      return res.status(400).json({ message: 'Food query parameter is required' });
    }

    const result = await IntegrationService.searchFood(food);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/integrations/fitbit/connect
// @desc    Get Fitbit OAuth URL
// @access  Private
router.get('/fitbit/connect', protect, async (req, res, next) => {
  try {
    const authUrl = IntegrationService.getFitbitAuthUrl();
    res.json({ success: true, authUrl });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/integrations/fitbit/callback
// @desc    Handle Fitbit OAuth callback
// @access  Private
router.get('/fitbit/callback', protect, async (req, res, next) => {
  try {
    const { code } = req.query;
    if (!code) {
      return res.status(400).json({ message: 'Authorization code is required' });
    }

    const tokenResult = await IntegrationService.exchangeFitbitCode(code);
    if (!tokenResult.success) {
      return res.status(400).json(tokenResult);
    }

    // Save tokens to user
    const user = await User.findById(req.user._id);
    user.integrations.fitbit = {
      accessToken: tokenResult.accessToken,
      refreshToken: tokenResult.refreshToken,
      userId: tokenResult.userId,
      connected: true,
    };
    await user.save();

    res.json({
      success: true,
      message: 'Fitbit account connected successfully',
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/integrations/fitbit/sync
// @desc    Sync data from Fitbit
// @access  Private
router.post('/fitbit/sync', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.integrations.fitbit?.connected) {
      return res.status(400).json({ message: 'Fitbit account not connected' });
    }

    const { date } = req.body;
    let accessToken = user.integrations.fitbit.accessToken;

    // Try to fetch data
    let activityData = await IntegrationService.fetchFitbitActivity(accessToken, date);

    // If token expired, refresh it
    if (!activityData.success && activityData.message?.includes('expired')) {
      const refreshResult = await IntegrationService.refreshFitbitToken(
        user.integrations.fitbit.refreshToken
      );

      if (refreshResult.success) {
        user.integrations.fitbit.accessToken = refreshResult.accessToken;
        user.integrations.fitbit.refreshToken = refreshResult.refreshToken;
        await user.save();

        accessToken = refreshResult.accessToken;
        activityData = await IntegrationService.fetchFitbitActivity(accessToken, date);
      }
    }

    if (!activityData.success) {
      return res.status(400).json(activityData);
    }

    // Sync data to metrics
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    let metric = await Metric.findOne({
      user: req.user._id,
      date: {
        $gte: new Date(targetDate),
        $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000),
      },
    });

    if (metric) {
      metric.steps = activityData.data.steps;
      metric.caloriesBurned = activityData.data.caloriesBurned;
      await metric.save();
    } else {
      metric = await Metric.create({
        user: req.user._id,
        date: targetDate,
        steps: activityData.data.steps,
        caloriesBurned: activityData.data.caloriesBurned,
      });
    }

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`user-${req.user._id}`).emit('data-synced', {
        source: 'fitbit',
        data: activityData.data,
      });
    }

    res.json({
      success: true,
      message: 'Data synced successfully',
      data: activityData.data,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/integrations/fitbit/disconnect
// @desc    Disconnect Fitbit account
// @access  Private
router.delete('/fitbit/disconnect', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.integrations.fitbit = {
      connected: false,
    };
    await user.save();

    res.json({ success: true, message: 'Fitbit account disconnected' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

