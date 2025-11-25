// src/controllers/recommendationController.js
const Property = require('../models/Property');
console.log("Loading recommendationController...");

/**
 * Calculate similarity score between two properties
 * @param {Object} baseProperty - The property user is viewing
 * @param {Object} candidateProperty - Property to compare against
 * @returns {number} - Similarity score (0-100)
 */
const calculateSimilarityScore = (baseProperty, candidateProperty) => {
  let score = 0;

  // 1. City Match (30 points) - Most important
  if (baseProperty.address?.city === candidateProperty.address?.city) {
    score += 30;
  }

  // 2. Price Similarity (25 points)
  const priceDiff = Math.abs(baseProperty.price - candidateProperty.price);
  const priceAvg = (baseProperty.price + candidateProperty.price) / 2;
  const priceDeviation = (priceDiff / priceAvg) * 100;
  
  if (priceDeviation <= 10) {
    score += 25; // Within 10% difference
  } else if (priceDeviation <= 20) {
    score += 20; // Within 20% difference
  } else if (priceDeviation <= 30) {
    score += 15; // Within 30% difference
  } else if (priceDeviation <= 50) {
    score += 10; // Within 50% difference
  }

  // 3. Bedroom Match (20 points)
  const bedroomDiff = Math.abs(
    (baseProperty.features?.bedrooms || 0) - (candidateProperty.features?.bedrooms || 0)
  );
  
  if (bedroomDiff === 0) {
    score += 20; // Exact match
  } else if (bedroomDiff === 1) {
    score += 15; // Off by 1
  } else if (bedroomDiff === 2) {
    score += 10; // Off by 2
  }

  // 4. Property Type Match (15 points)
  if (baseProperty.type === candidateProperty.type) {
    score += 15;
  }

  // 5. Amenities Match (10 points)
  const baseAmenities = baseProperty.amenities || [];
  const candidateAmenities = candidateProperty.amenities || [];
  
  if (baseAmenities.length > 0) {
    const commonAmenities = baseAmenities.filter(amenity => 
      candidateAmenities.includes(amenity)
    );
    const amenitySimilarity = (commonAmenities.length / baseAmenities.length) * 10;
    score += amenitySimilarity;
  }

  // 6. Bathroom Match (5 points)
  const bathroomDiff = Math.abs(
    (baseProperty.features?.bathrooms || 0) - (candidateProperty.features?.bathrooms || 0)
  );
  
  if (bathroomDiff === 0) {
    score += 5;
  } else if (bathroomDiff <= 1) {
    score += 3;
  }

  // 7. Size/Square Footage Match (5 points)
  if (baseProperty.features?.sqft && candidateProperty.features?.sqft) {
    const sizeDiff = Math.abs(baseProperty.features.sqft - candidateProperty.features.sqft);
    const sizeAvg = (baseProperty.features.sqft + candidateProperty.features.sqft) / 2;
    const sizeDeviation = (sizeDiff / sizeAvg) * 100;
    
    if (sizeDeviation <= 20) {
      score += 5; // Within 20% size difference
    } else if (sizeDeviation <= 40) {
      score += 3;
    }
  }

  // 8. Rating Bonus (up to 10 points)
  // Higher rated properties get bonus points
  if (candidateProperty.averageRating) {
    score += (candidateProperty.averageRating / 5) * 10;
  }

  return Math.round(score);
};

/**
 * @desc    Get recommended properties based on a property
 * @route   GET /api/recommendations/property/:id
 * @access  Public
 */
const getPropertyRecommendations = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit = 10 } = req.query;

    // Get the base property
    const baseProperty = await Property.findById(id);

    if (!baseProperty) {
      return res.status(404).json({
        success: false,
        message: 'Property not found'
      });
    }

    // Find candidate properties (exclude the current one)
    const candidateProperties = await Property.find({
      _id: { $ne: id },
      isActive: true,
      status: 'available'
    }).lean();

    // Calculate similarity scores for all candidates
    const scoredProperties = candidateProperties.map(candidate => {
      const score = calculateSimilarityScore(baseProperty, candidate);
      return {
        ...candidate,
        similarityScore: score
      };
    });

    // Sort by similarity score (highest first)
    scoredProperties.sort((a, b) => b.similarityScore - a.similarityScore);

    // Get top N recommendations
    const recommendations = scoredProperties.slice(0, parseInt(limit));

    res.status(200).json({
      success: true,
      count: recommendations.length,
      data: {
        baseProperty: {
          id: baseProperty._id,
          title: baseProperty.title,
          price: baseProperty.price,
          city: baseProperty.address?.city
        },
        recommendations: recommendations.map(prop => ({
          _id: prop._id,
          title: prop.title,
          description: prop.description,
          price: prop.price,
          currency: prop.currency,
          type: prop.type,
          address: prop.address,
          features: prop.features,
          amenities: prop.amenities,
          images: prop.images,
          averageRating: prop.averageRating,
          similarityScore: prop.similarityScore,
          matchReasons: generateMatchReasons(baseProperty, prop)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Generate human-readable match reasons
 */
const generateMatchReasons = (baseProperty, matchedProperty) => {
  const reasons = [];

  if (baseProperty.address?.city === matchedProperty.address?.city) {
    reasons.push(`Same location: ${baseProperty.address.city}`);
  }

  if (baseProperty.type === matchedProperty.type) {
    reasons.push(`Same property type: ${baseProperty.type}`);
  }

  if (baseProperty.features?.bedrooms === matchedProperty.features?.bedrooms) {
    reasons.push(`Same number of bedrooms: ${baseProperty.features.bedrooms}`);
  }

  const priceDiff = Math.abs(baseProperty.price - matchedProperty.price);
  const priceAvg = (baseProperty.price + matchedProperty.price) / 2;
  const priceDeviation = (priceDiff / priceAvg) * 100;
  
  if (priceDeviation <= 20) {
    reasons.push('Similar price range');
  }

  const baseAmenities = baseProperty.amenities || [];
  const matchedAmenities = matchedProperty.amenities || [];
  const commonAmenities = baseAmenities.filter(amenity => 
    matchedAmenities.includes(amenity)
  );
  
  if (commonAmenities.length > 0) {
    reasons.push(`Shared amenities: ${commonAmenities.join(', ')}`);
  }

  return reasons;
};

/**
 * @desc    Get personalized recommendations for a user
 * @route   GET /api/recommendations/for-you
 * @access  Private
 */
const getPersonalizedRecommendations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 10 } = req.query;

    // Get user's recently viewed properties
    // For now, we'll use a simple approach: high-rated properties in popular cities
    
    const recommendations = await Property.find({
      isActive: true,
      status: 'available'
    })
      .sort({ 
        averageRating: -1,  // Highest rated first
        views: -1,          // Most viewed
        createdAt: -1       // Newest
      })
      .limit(parseInt(limit))
      .lean();

    res.status(200).json({
      success: true,
      count: recommendations.length,
      data: {
        recommendations
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get rule-based recommendations
 * @route   GET /api/recommendations/smart
 * @access  Public
 */
const getSmartRecommendations = async (req, res, next) => {
  try {
    const { 
      city, 
      minPrice, 
      maxPrice, 
      bedrooms, 
      type,
      limit = 10 
    } = req.query;

    // Build filter based on user preferences
    const filter = {
      isActive: true,
      status: 'available'
    };

    if (city) {
      filter['address.city'] = new RegExp(city, 'i');
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseInt(minPrice);
      if (maxPrice) filter.price.$lte = parseInt(maxPrice);
    }

    if (bedrooms) {
      filter['features.bedrooms'] = parseInt(bedrooms);
    }

    if (type) {
      filter.type = type;
    }

    // Get properties matching criteria
    const recommendations = await Property.find(filter)
      .sort({ 
        averageRating: -1,  // Prioritize high-rated
        views: -1,          // Then popular ones
        createdAt: -1       // Then newest
      })
      .limit(parseInt(limit))
      .lean();

    res.status(200).json({
      success: true,
      count: recommendations.length,
      data: {
        filters: { city, minPrice, maxPrice, bedrooms, type },
        recommendations
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPropertyRecommendations,
  getPersonalizedRecommendations,
  getSmartRecommendations
};