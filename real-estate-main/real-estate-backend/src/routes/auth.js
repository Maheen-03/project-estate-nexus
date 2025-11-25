// src/routes/auth.js - Authentication routes
const express = require('express');
const {
  register,
  login,
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
  logout
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');
const { uploadSingle, handleUploadError } = require('../middleware/upload');
const {
  validateUserRegistration,
  validateUserLogin
} = require('../middleware/validation');

const router = express.Router();

// Public routes
router.post('/register', validateUserRegistration, register);
router.post('/login', validateUserLogin, login);

// Protected routes
router.use(protect); // All routes below this middleware are protected

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/avatar', uploadSingle, handleUploadError, uploadAvatar);
router.put('/change-password', changePassword);
router.post('/logout', logout);

module.exports = router;
















// const express = require('express');

// console.log("✅ auth.js loaded");

// // Debug each import step by step
// console.log("🔍 Step 1: Importing authController...");
// const {
//   register,
//   login,
//   getProfile,
//   updateProfile,
//   uploadAvatar,
//   changePassword,
//   logout
// } = require('../controllers/authController');

// console.log("🔍 Step 2: authController imported successfully");
// console.log('register:', typeof register);
// console.log('login:', typeof login);

// console.log("🔍 Step 3: Importing auth middleware...");
// const { protect } = require('../middleware/auth');
// console.log("🔍 Step 4: auth middleware imported successfully");
// console.log('protect:', typeof protect);

// console.log("🔍 Step 5: Importing upload middleware...");
// const { uploadSingle, handleUploadError } = require('../middleware/upload');
// console.log("🔍 Step 6: upload middleware imported successfully");
// console.log('uploadSingle:', typeof uploadSingle);
// console.log('handleUploadError:', typeof handleUploadError);

// console.log("🔍 Step 7: Importing validation middleware...");
// const {
//   validateUserRegistration,
//   validateUserLogin
// } = require('../middleware/validation');
// console.log("🔍 Step 8: validation middleware imported successfully");
// console.log('validateUserRegistration:', typeof validateUserRegistration);
// console.log('validateUserLogin:', typeof validateUserLogin);

// console.log("🔍 Step 9: Creating router...");
// const router = express.Router();

// console.log("🔍 Step 10: About to define routes...");

// // Public routes
// console.log("🔍 Step 11: Defining register route...");
// router.post('/register', validateUserRegistration, register);

// console.log("🔍 Step 12: Defining login route...");
// router.post('/login', validateUserLogin, login);

// console.log("🔍 Step 13: Setting up protected routes middleware...");
// // Protected routes
// router.use(protect); // All routes below this middleware are protected

// console.log("🔍 Step 14: Defining protected routes...");
// router.get('/profile', getProfile);
// router.put('/profile', updateProfile);
// router.post('/avatar', uploadSingle, handleUploadError, uploadAvatar);
// router.put('/change-password', changePassword);
// router.post('/logout', logout);

// console.log("🔍 Step 15: All routes defined successfully!");

// module.exports = router;