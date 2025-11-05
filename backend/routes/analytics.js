const express = require('express');
const AnalyticsService = require('../services/analyticsService');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/analytics/weekly
// @desc    Get weekly trends
// @access  Private
router.get('/weekly', protect, async (req, res, next) => {
  try {
    const { startDate } = req.query;
    const trends = await AnalyticsService.getWeeklyTrends(req.user._id, startDate);
    res.json({ success: true, ...trends });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/analytics/summary
// @desc    Get weekly summary with insights
// @access  Private
router.get('/summary', protect, async (req, res, next) => {
  try {
    const summary = await AnalyticsService.getWeeklySummary(req.user._id);
    res.json({ success: true, ...summary });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

