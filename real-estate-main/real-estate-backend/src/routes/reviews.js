

const express = require('express');



const {
  getPropertyReviews,
  addReview,
  updateReview,
  deleteReview,
  markReviewHelpful,
  getMyReviews
} = require('../controllers/reviewController');

const { protect, authorize } = require('../middleware/auth');
const {
  validateReviewCreation,
  validateObjectId
} = require('../middleware/validation');

const router = express.Router();

console.log('protect:', protect);
console.log('authorize:', authorize);
console.log('validateObjectId:', validateObjectId);
console.log('validateReviewCreation:', validateReviewCreation);
console.log('getPropertyReviews:', getPropertyReviews);



// Public routes
router.get('/property/:propertyId', 
  validateObjectId('propertyId'),
  getPropertyReviews
);

// Protected routes
router.use(protect);

// Routes for authenticated users
router.get('/my-reviews', getMyReviews);
router.post('/property/:propertyId',
  validateObjectId('propertyId'),
  validateReviewCreation,
  addReview
);
router.put('/:id',
  validateObjectId(),
  validateReviewCreation,
  updateReview
);
router.delete('/:id', validateObjectId(), deleteReview);
router.post('/:id/helpful', validateObjectId(), markReviewHelpful);

module.exports = router;