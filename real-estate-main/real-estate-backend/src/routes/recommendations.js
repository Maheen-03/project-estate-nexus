

// src/routes/recommendations.js
const express = require('express');
const {
  getPropertyRecommendations,
  getPersonalizedRecommendations,
  getSmartRecommendations
} = require('../controllers/recommendationController');

console.log({
  getPropertyRecommendations,
  getPersonalizedRecommendations,
  getSmartRecommendations
});

const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/properties/:id', getPropertyRecommendations);
router.get('/smart', getSmartRecommendations);

// Protected routes (optional auth - works with or without login)
router.get('/for-you', optionalAuth, getPersonalizedRecommendations);



module.exports = router;