const mongoose = require('mongoose');

const metricSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
    index: true,
  },
  steps: {
    type: Number,
    default: 0,
    min: 0,
  },
  caloriesConsumed: {
    type: Number,
    default: 0,
    min: 0,
  },
  caloriesBurned: {
    type: Number,
    default: 0,
    min: 0,
  },
  waterIntake: {
    type: Number, // in ml
    default: 0,
    min: 0,
  },
  sleepHours: {
    type: Number,
    default: 0,
    min: 0,
    max: 24,
  },
  workouts: [{
    type: {
      type: String,
      enum: ['cardio', 'strength', 'yoga', 'running', 'cycling', 'swimming', 'other'],
      required: true,
    },
    duration: {
      type: Number, // in minutes
      required: true,
      min: 0,
    },
    caloriesBurned: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Compound index for efficient queries
metricSchema.index({ user: 1, date: -1 });
metricSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Metric', metricSchema);

