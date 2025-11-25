const Review = require('../models/Review');
const Property = require('../models/Property');

/**
 * @desc    Get all reviews for a property
 * @route   GET /api/reviews/property/:propertyId
 * @access  Public
 */
const getPropertyReviews = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { page = 1, limit = 10, sortBy = 'createdAt', order = 'desc' } = req.query;

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found'
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === 'asc' ? 1 : -1;

    const reviews = await Review.find({ 
      property: propertyId, 
      isApproved: true 
    })
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('user', 'name avatar')
      .lean();

    const totalReviews = await Review.countDocuments({ 
      property: propertyId, 
      isApproved: true 
    });

    // Calculate average rating
    const ratingStats = await Review.getAverageRating(propertyId);

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: {
        reviews,
        stats: ratingStats,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalReviews / parseInt(limit)),
          totalReviews
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add review for a property
 * @route   POST /api/reviews/property/:propertyId
 * @access  Private
 */
const addReview = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { rating, comment, title } = req.body;

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found'
      });
    }

    // Check if user already reviewed this property
    const existingReview = await Review.findOne({
      property: propertyId,
      user: req.user.id
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this property'
      });
    }

    // Prevent property owner from reviewing their own property
    if (property.agent.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Property owners cannot review their own properties'
      });
    }

    const review = await Review.create({
      rating,
      comment,
      title,
      property: propertyId,
      user: req.user.id
    });

    await review.populate('user', 'name avatar');

    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      data: {
        review
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update review
 * @route   PUT /api/reviews/:id
 * @access  Private (Review owner only)
 */
const updateReview = async (req, res, next) => {
  try {
    let review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user owns the review
    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review'
      });
    }

    const { rating, comment, title } = req.body;
    
    review = await Review.findByIdAndUpdate(
      req.params.id,
      { rating, comment, title },
      { new: true, runValidators: true }
    ).populate('user', 'name avatar');

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: {
        review
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete review
 * @route   DELETE /api/reviews/:id
 * @access  Private (Review owner or Admin)
 */
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check authorization (review owner or admin)
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review'
      });
    }

    await Review.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark review as helpful/not helpful
 * @route   POST /api/reviews/:id/helpful
 * @access  Private
 */
const markReviewHelpful = async (req, res, next) => {
  try {
    const { helpful } = req.body; // true for helpful, false for not helpful
    
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    await review.markHelpful(helpful);

    res.status(200).json({
      success: true,
      message: `Review marked as ${helpful ? 'helpful' : 'not helpful'}`,
      data: {
        isHelpful: review.isHelpful
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's reviews
 * @route   GET /api/reviews/my-reviews
 * @access  Private
 */
const getMyReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const reviews = await Review.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('property', 'title images address price')
      .lean();

    const totalReviews = await Review.countDocuments({ user: req.user.id });

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: {
        reviews,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalReviews / parseInt(limit)),
          totalReviews
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPropertyReviews,
  addReview,
  updateReview,
  deleteReview,
  markReviewHelpful,
  getMyReviews
};
    