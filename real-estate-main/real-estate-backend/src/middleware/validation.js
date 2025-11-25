const { body, param, query, validationResult } = require('express-validator');

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.param,
      message: error.msg,
      value: error.value
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errorMessages
    });
  }
  next();
};

/**
 * User registration validation
 */
const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  
  handleValidationErrors
];

/**
 * User login validation
 */
const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  
  handleValidationErrors
];

/**
 * Property creation validation
 */
const validatePropertyCreation = [
  body('title')
    .trim()
    .isLength({ min: 10, max: 100 })
    .withMessage('Title must be between 10 and 100 characters'),
  
  body('description')
    .trim()
    .isLength({ min: 50, max: 2000 })
    .withMessage('Description must be between 50 and 2000 characters'),
  
  body('price')
    .isNumeric()
    .custom(value => value > 0)
    .withMessage('Price must be a positive number'),
  
  body('type')
    .isIn(['House', 'Apartment', 'Condo', 'Villa', 'Townhouse', 'Land', 'Commercial', 'Office', 'Other'])
    .withMessage('Please provide a valid property type'),
  
  body('address.street')
    .trim()
    .notEmpty()
    .withMessage('Street address is required'),
  
  body('address.city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  
  body('address.state')
    .trim()
    .notEmpty()
    .withMessage('State is required'),
  
  body('address.zipCode')
    .trim()
    .notEmpty()
    .withMessage('Zip code is required'),
  
  // body('location.coordinates')
  //   .isArray({ min: 2, max: 2 })
  //   .withMessage('Location coordinates must be an array of [longitude, latitude]')
  //   .custom(value => {
  //     const [lng, lat] = value;
  //     if (typeof lng !== 'number' || typeof lat !== 'number') {
  //       throw new Error('Coordinates must be numbers');
  //     }
  //     if (lng < -180 || lng > 180) {
  //       throw new Error('Longitude must be between -180 and 180');
  //     }
  //     if (lat < -90 || lat > 90) {
  //       throw new Error('Latitude must be between -90 and 90');
  //     }
  //     return true;
  //   }),


  body('location.coordinates')
  .isArray({ min: 2, max: 2 })
  .withMessage('Location coordinates must be an array of [longitude, latitude]')
  .custom(value => {
    // Convert strings to numbers for validation
    const coords = value.map(v => typeof v === 'string' ? parseFloat(v) : v);
    const [lng, lat] = coords;
    
    if (isNaN(lng) || isNaN(lat)) {
      throw new Error('Coordinates must be valid numbers');
    }
    if (lng < -180 || lng > 180) {
      throw new Error('Longitude must be between -180 and 180');
    }
    if (lat < -90 || lat > 90) {
      throw new Error('Latitude must be between -90 and 90');
    }
    return true;
  }),






  
  body('features.bedrooms')
    .isInt({ min: 0 })
    .withMessage('Bedrooms must be a non-negative integer'),
  
  body('features.bathrooms')
    .isNumeric()
    .custom(value => value >= 0)
    .withMessage('Bathrooms must be a non-negative number'),
  
  body('features.sqft')
    .isInt({ min: 1 })
    .withMessage('Square footage must be a positive integer'),
  
  handleValidationErrors
];

/**
 * Review creation validation
 */
const validateReviewCreation = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  
  body('comment')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Comment must be between 10 and 1000 characters'),
  
  body('title')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Title cannot be more than 100 characters'),
  
  handleValidationErrors
];

/**
 * MongoDB ObjectId validation
 */
const validateObjectId = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`Invalid ${paramName} format`),
  
  handleValidationErrors
];

/**
 * Query parameter validation for property search
 */
const validatePropertyQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
  
  query('minPrice')
    .optional()
    .isNumeric()
    .custom(value => value >= 0)
    .withMessage('Minimum price must be non-negative'),
  
  query('maxPrice')
    .optional()
    .isNumeric()
    .custom(value => value >= 0)
    .withMessage('Maximum price must be non-negative'),
  
  query('bedrooms')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Bedrooms must be a non-negative integer'),
  
  query('bathrooms')
    .optional()
    .isNumeric()
    .custom(value => value >= 0)
    .withMessage('Bathrooms must be non-negative'),
  
  query('type')
    .optional()
    .isIn(['House', 'Apartment', 'Condo', 'Villa', 'Townhouse', 'Land', 'Commercial', 'Office', 'Other'])
    .withMessage('Invalid property type'),
  
  query('sortBy')
    .optional()
    .isIn(['price', 'createdAt', 'views', 'title'])
    .withMessage('Invalid sort field'),
  
  query('order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Order must be asc or desc'),
  
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateUserRegistration,
  validateUserLogin,
  validatePropertyCreation,
  validateReviewCreation,
  validateObjectId,
  validatePropertyQuery
};
