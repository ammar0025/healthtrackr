const cron = require('node-cron');
const User = require('../models/User');
const AnalyticsService = require('../services/analyticsService');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Run every Monday at 9 AM
const scheduleWeeklySummary = () => {
  cron.schedule('0 9 * * 1', async () => {
    console.log('Running weekly summary job...');
    
    try {
      const users = await User.find({});
      
      for (const user of users) {
        try {
          const summary = await AnalyticsService.getWeeklySummary(user._id);
          
          const emailContent = `
            <h2>Your Weekly Health Summary</h2>
            <h3>Weekly Averages</h3>
            <ul>
              <li>Steps: ${summary.averages.steps}</li>
              <li>Calories Consumed: ${summary.averages.caloriesConsumed}</li>
              <li>Calories Burned: ${summary.averages.caloriesBurned}</li>
              <li>Water Intake: ${summary.averages.waterIntake}ml</li>
              <li>Sleep Hours: ${summary.averages.sleepHours}</li>
              <li>Workouts: ${summary.averages.workouts}</li>
              <li>Health Score: ${summary.averages.healthScore}/100</li>
            </ul>
            <h3>Current Streak: ${summary.streaks.current} days</h3>
            <h3>Insights</h3>
            <ul>
              ${summary.insights.map(insight => `<li>${insight.message}</li>`).join('')}
            </ul>
          `;

          await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: user.email,
            subject: 'Your Weekly Health Summary - HealthTrackr',
            html: emailContent,
          });

          console.log(`Weekly summary sent to ${user.email}`);
        } catch (error) {
          console.error(`Error sending summary to ${user.email}:`, error);
        }
      }
    } catch (error) {
      console.error('Error in weekly summary job:', error);
    }
  });

  console.log('Weekly summary job scheduled (Mondays at 9 AM)');
};

module.exports = scheduleWeeklySummary;

