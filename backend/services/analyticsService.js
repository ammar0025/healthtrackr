const Metric = require('../models/Metric');
const Goal = require('../models/Goal');
const { getRedisClient } = require('../config/database');

class AnalyticsService {
  // Calculate health score (0-100)
  static calculateHealthScore(metrics) {
    let score = 0;
    const weights = {
      steps: 0.25,
      sleep: 0.30,
      water: 0.20,
      calories: 0.15,
      workouts: 0.10,
    };

    // Steps (ideal: 10000 steps)
    const stepsScore = Math.min((metrics.steps / 10000) * 100, 100) * weights.steps;
    
    // Sleep (ideal: 7-9 hours)
    const sleepScore = metrics.sleepHours >= 7 && metrics.sleepHours <= 9
      ? 100 * weights.sleep
      : metrics.sleepHours < 7
      ? (metrics.sleepHours / 7) * 100 * weights.sleep
      : (9 / metrics.sleepHours) * 100 * weights.sleep;

    // Water (ideal: 2000ml)
    const waterScore = Math.min((metrics.waterIntake / 2000) * 100, 100) * weights.water;

    // Calories balance (ideal: consumed - burned = 0)
    const calorieBalance = metrics.caloriesConsumed - metrics.caloriesBurned;
    const caloriesScore = Math.max(0, 100 - Math.abs(calorieBalance) / 50) * weights.calories;

    // Workouts (ideal: 1 workout)
    const workoutsScore = Math.min(metrics.workouts.length * 100, 100) * weights.workouts;

    score = stepsScore + sleepScore + waterScore + caloriesScore + workoutsScore;
    return Math.round(score);
  }

  // Get weekly trends
  static async getWeeklyTrends(userId, startDate = null) {
    const redisClient = getRedisClient();
    const cacheKey = `analytics:weekly:${userId}:${startDate || 'current'}`;

    if (redisClient) {
      try {
        const cached = await redisClient.get(cacheKey);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (error) {
        console.error('Redis cache error:', error);
      }
    }

    const start = startDate ? new Date(startDate) : new Date();
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);

    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const metrics = await Metric.find({
      user: userId,
      date: { $gte: start, $lte: end },
    }).sort({ date: 1 });

    const trends = {
      steps: [],
      caloriesConsumed: [],
      caloriesBurned: [],
      waterIntake: [],
      sleepHours: [],
      workouts: [],
      healthScores: [],
      dates: [],
    };

    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];

      const dayMetric = metrics.find(m => {
        const mDate = new Date(m.date).toISOString().split('T')[0];
        return mDate === dateStr;
      });

      trends.dates.push(dateStr);
      trends.steps.push(dayMetric?.steps || 0);
      trends.caloriesConsumed.push(dayMetric?.caloriesConsumed || 0);
      trends.caloriesBurned.push(dayMetric?.caloriesBurned || 0);
      trends.waterIntake.push(dayMetric?.waterIntake || 0);
      trends.sleepHours.push(dayMetric?.sleepHours || 0);
      trends.workouts.push(dayMetric?.workouts.length || 0);

      if (dayMetric) {
        trends.healthScores.push(this.calculateHealthScore(dayMetric));
      } else {
        trends.healthScores.push(0);
      }
    }

    const result = {
      trends,
      averages: {
        steps: Math.round(trends.steps.reduce((a, b) => a + b, 0) / 7),
        caloriesConsumed: Math.round(trends.caloriesConsumed.reduce((a, b) => a + b, 0) / 7),
        caloriesBurned: Math.round(trends.caloriesBurned.reduce((a, b) => a + b, 0) / 7),
        waterIntake: Math.round(trends.waterIntake.reduce((a, b) => a + b, 0) / 7),
        sleepHours: (trends.sleepHours.reduce((a, b) => a + b, 0) / 7).toFixed(1),
        workouts: (trends.workouts.reduce((a, b) => a + b, 0) / 7).toFixed(1),
        healthScore: Math.round(trends.healthScores.reduce((a, b) => a + b, 0) / 7),
      },
    };

    // Cache for 1 hour
    if (redisClient) {
      try {
        await redisClient.setEx(cacheKey, 3600, JSON.stringify(result));
      } catch (error) {
        console.error('Redis cache error:', error);
      }
    }

    return result;
  }

  // Get weekly summary
  static async getWeeklySummary(userId) {
    const trends = await this.getWeeklyTrends(userId);
    const goals = await Goal.find({ user: userId, isActive: true });

    const streaks = await this.calculateStreaks(userId);
    const insights = this.generateInsights(trends, goals, streaks);

    return {
      ...trends,
      streaks,
      insights,
    };
  }

  // Calculate streaks
  static async calculateStreaks(userId) {
    const metrics = await Metric.find({
      user: userId,
    }).sort({ date: -1 }).limit(30);

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    for (let i = 0; i < metrics.length; i++) {
      const metric = metrics[i];
      const hasActivity = metric.steps > 0 || metric.workouts.length > 0;

      if (hasActivity) {
        if (i === 0) currentStreak++;
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }

    return {
      current: currentStreak,
      longest: longestStreak,
    };
  }

  // Generate insights
  static generateInsights(trends, goals, streaks) {
    const insights = [];
    const avg = trends.averages;

    // Steps insight
    if (avg.steps < 5000) {
      insights.push({
        type: 'warning',
        category: 'steps',
        message: 'Your average steps are below recommended. Try to aim for at least 10,000 steps daily.',
      });
    } else if (avg.steps >= 10000) {
      insights.push({
        type: 'success',
        category: 'steps',
        message: 'Great job! You\'re consistently hitting your step goals.',
      });
    }

    // Sleep insight
    if (avg.sleepHours < 7) {
      insights.push({
        type: 'warning',
        category: 'sleep',
        message: 'Your sleep hours are below recommended. Aim for 7-9 hours for optimal health.',
      });
    } else if (avg.sleepHours >= 7 && avg.sleepHours <= 9) {
      insights.push({
        type: 'success',
        category: 'sleep',
        message: 'Excellent! You\'re maintaining a healthy sleep schedule.',
      });
    }

    // Water insight
    if (avg.waterIntake < 1500) {
      insights.push({
        type: 'warning',
        category: 'water',
        message: 'Increase your water intake. Aim for at least 2L daily.',
      });
    }

    // Streak insight
    if (streaks.current >= 7) {
      insights.push({
        type: 'success',
        category: 'streak',
        message: `Amazing! You're on a ${streaks.current}-day streak. Keep it up!`,
      });
    }

    return insights;
  }
}

module.exports = AnalyticsService;

