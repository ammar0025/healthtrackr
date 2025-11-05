const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { upload, uploadToS3 } = require('../utils/upload');

const router = express.Router();

// @route   GET /api/user/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        dateOfBirth: user.dateOfBirth,
        height: user.height,
        weight: user.weight,
        gender: user.gender,
        integrations: user.integrations,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/user/update
// @desc    Update user profile
// @access  Private
router.put('/update', protect, [
  body('name').optional().trim().notEmpty(),
  body('dateOfBirth').optional().isISO8601(),
  body('height').optional().isFloat({ min: 0 }),
  body('weight').optional().isFloat({ min: 0 }),
  body('gender').optional().isIn(['male', 'female', 'other']),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const fieldsToUpdate = {};
    const allowedFields = ['name', 'dateOfBirth', 'height', 'weight', 'gender'];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        fieldsToUpdate[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      fieldsToUpdate,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        dateOfBirth: user.dateOfBirth,
        height: user.height,
        weight: user.weight,
        gender: user.gender,
      },
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/user/upload-avatar
// @desc    Upload user avatar
// @access  Private
router.post('/upload-avatar', protect, upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an image file' });
    }

    const avatarUrl = await uploadToS3(req.file, req.user._id);

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true }
    );

    // Emit real-time update via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.to(`user-${req.user._id}`).emit('profile-updated', {
        avatar: avatarUrl,
      });
    }

    res.json({
      success: true,
      avatar: user.avatar,
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/user/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', protect, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(req.body.currentPassword);

    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = req.body.newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

