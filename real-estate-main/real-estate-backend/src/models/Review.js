

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  rating: {
    type: Number,
    required: [true, 'Please provide a rating'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  title: {
    type: String,
    trim: true,
    maxlength: [100, 'Review title cannot be more than 100 characters']
  },
  comment: {
    type: String,
    required: [true, 'Please provide a comment'],
    trim: true,
    maxlength: [1000, 'Comment cannot be more than 1000 characters']
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Review must belong to a property']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Review must belong to a user']
  },
  isApproved: {
    type: Boolean,
    default: true
  },
  isHelpful: {
    upvotes: {
      type: Number,
      default: 0
    },
    downvotes: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
reviewSchema.index({ property: 1 });
reviewSchema.index({ user: 1 });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ createdAt: -1 });

// Compound index to ensure one review per user per property
reviewSchema.index({ property: 1, user: 1 }, { unique: true });

// Virtual for helpful score
reviewSchema.virtual('helpfulScore').get(function() {
  return this.isHelpful.upvotes - this.isHelpful.downvotes;
});

// Static method to calculate average rating for a property
reviewSchema.statics.getAverageRating = async function(propertyId) {
  const stats = await this.aggregate([
    {
      $match: { property: propertyId, isApproved: true }
    },
    {
      $group: {
        _id: '$property',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);

  if (stats.length > 0) {
    return {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      totalReviews: stats[0].totalReviews
    };
  } else {
    return {
      averageRating: 0,
      totalReviews: 0
    };
  }
};

// Method to mark review as helpful
reviewSchema.methods.markHelpful = async function(isHelpful) {
  if (isHelpful) {
    this.isHelpful.upvotes += 1;
  } else {
    this.isHelpful.downvotes += 1;
  }
  return await this.save();
};

// Pre-remove middleware to update property rating when review is deleted
reviewSchema.pre('remove', async function(next) {
  try {
    // Recalculate property average rating after review deletion
    const Property = mongoose.model('Property');
    const stats = await this.constructor.getAverageRating(this.property);
    
    await Property.findByIdAndUpdate(this.property, {
      averageRating: stats.averageRating,
      reviewCount: stats.totalReviews
    });
    
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('Review', reviewSchema);


      