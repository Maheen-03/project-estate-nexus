// const express = require('express');



// const {
//   getProperties,
//   getProperty,
//   createProperty,
//   updateProperty,
//   deleteProperty,
//   deletePropertyImage,
//   getPropertiesNear,
//   getMyProperties
// } = require('../controllers/propertyController');

// const { protect, authorize, optionalAuth } = require('../middleware/auth');
// const { uploadMultiple, handleUploadError } = require('../middleware/upload');
// const {
//   validatePropertyCreation,
//   validateObjectId,
//   validatePropertyQuery
// } = require('../middleware/validation');

// console.log('>>> propertyRoutes imports:');
// console.log({
//   getProperties,
//   getProperty,
//   createProperty,
//   updateProperty,
//   deleteProperty,
//   deletePropertyImage,
//   getPropertiesNear,
//   getMyProperties
// });
// console.log({
//   protect,
//   authorize,
//   optionalAuth,
//   uploadMultiple,
//   handleUploadError,
//   validatePropertyCreation,
//   validateObjectId,
//   validatePropertyQuery
// });


// const router = express.Router();

// // Public routes
// router.get('/', validatePropertyQuery, getProperties);
// router.get('/near/:longitude/:latitude', getPropertiesNear);
// router.get('/:id', validateObjectId(), optionalAuth, getProperty);

// // Protected routes
// router.use(protect);

// // Routes for all authenticated users
// router.get('/user/my-properties', getMyProperties);

// // Routes for agents and admins only
// router.post(
//   '/',
//   authorize('agent', 'admin'),
//   uploadMultiple,
//   handleUploadError,
//   validatePropertyCreation,
//   createProperty
// );

// router.put(
//   '/:id',
//   validateObjectId(),
//   uploadMultiple,
//   handleUploadError,
//   updateProperty
// );

// router.delete('/:id', validateObjectId(), deleteProperty);
// router.delete('/:id/images/:imageId', 
//   validateObjectId(),
//   validateObjectId('imageId'),
//   deletePropertyImage
// );

// module.exports = router;


const express = require('express');

const {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  deletePropertyImage,
  getPropertiesNear,
  getMyProperties
} = require('../controllers/propertyController');

// require middlewares BEFORE you reference them
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { uploadMultiple, handleUploadError } = require('../middleware/upload');
const {
  validatePropertyCreation,
  validateObjectId,
  validatePropertyQuery
} = require('../middleware/validation');

console.log('>>> propertyRoutes imports:');
console.log({
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  deletePropertyImage,
  getPropertiesNear,
  getMyProperties
});

// if you still want to debug middleware exports, log them AFTER the requires:
console.log({
  protect: typeof protect,
  authorize: typeof authorize,
  optionalAuth: typeof optionalAuth,
  uploadMultiple: typeof uploadMultiple,
  handleUploadError: typeof handleUploadError,
  validatePropertyCreation: typeof validatePropertyCreation,
  validateObjectId: typeof validateObjectId,
  validatePropertyQuery: typeof validatePropertyQuery
});

const router = express.Router();

// Public routes
router.get('/', validatePropertyQuery, getProperties);
router.get('/near/:longitude/:latitude', getPropertiesNear);
router.get('/:id', validateObjectId(), optionalAuth, getProperty);

// Protected routes
router.use(protect);

// Routes for all authenticated users
router.get('/user/my-properties', getMyProperties);

// Routes for agents and admins only
router.post(
  '/',
  authorize('agent', 'admin'),
  uploadMultiple,
  handleUploadError,
  validatePropertyCreation,
  createProperty
);

router.put(
  '/:id',
  validateObjectId(),
  uploadMultiple,
  handleUploadError,
  updateProperty
);

router.delete('/:id', validateObjectId(), deleteProperty);
router.delete('/:id/images/:imageId', 
  validateObjectId(),
  validateObjectId('imageId'),
  deletePropertyImage
);

module.exports = router;
