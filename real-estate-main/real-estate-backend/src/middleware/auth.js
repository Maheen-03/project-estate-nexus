//auth.js middleware

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect routes - Authentication required
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Make sure token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route. Please login.'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from token
      const user = await User.findById(decoded.id).select('+isActive');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'No user found with this token'
        });
      }

      // Check if user account is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Your account has been deactivated. Please contact support.'
        });
      }

      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route. Invalid token.'
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Grant access to specific roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (user && user.isActive) {
          req.user = user;
        }
      } catch (error) {
        // Token invalid, but we don't fail - just continue without user
        console.log('Optional auth: Invalid token, continuing without user');
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  protect,
  authorize,
  optionalAuth
};






















// const express = require('express');

// // put this at the top
// console.log("✅ auth.js loaded");

// const {
//   register,
//   login,
//   getProfile,
//   updateProfile,
//   uploadAvatar,
//   changePassword,
//   logout
// } = require('../controllers/authController');

// const { protect } = require('../middleware/auth');
// const { uploadSingle, handleUploadError } = require('../middleware/upload');
// const {
//   validateUserRegistration,
//   validateUserLogin
// } = require('../middleware/validation');

// // Add these debug logs
// console.log('🔍 Debug - Controller functions:');
// console.log('register:', typeof register);
// console.log('login:', typeof login);
// console.log('getProfile:', typeof getProfile);
// console.log('updateProfile:', typeof updateProfile);
// console.log('uploadAvatar:', typeof uploadAvatar);
// console.log('changePassword:', typeof changePassword);
// console.log('logout:', typeof logout);

// console.log('🔍 Debug - Validation functions:');
// console.log('validateUserRegistration:', typeof validateUserRegistration);
// console.log('validateUserLogin:', typeof validateUserLogin);

// console.log('🔍 Debug - Middleware functions:');
// console.log('protect:', typeof protect);
// console.log('uploadSingle:', typeof uploadSingle);
// console.log('handleUploadError:', typeof handleUploadError);

// const router = express.Router();

// // Public routes
// router.post('/register', validateUserRegistration, register);
// router.post('/login', validateUserLogin, login);

// // Protected routes
// router.use(protect); // All routes below this middleware are protected

// router.get('/profile', getProfile);
// router.put('/profile', updateProfile);
// router.post('/avatar', uploadSingle, handleUploadError, uploadAvatar);
// router.put('/change-password', changePassword);
// router.post('/logout', logout);

// module.exports = router;