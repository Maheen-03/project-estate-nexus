// Create test.js in E:\fyp\Project2\estatenexus\real-estate-backend\test.js
console.log("Testing authController import...");

try {
  const authController = require('./src/controllers/authController');
  console.log("authController imported:", Object.keys(authController));
  console.log("login function:", typeof authController.login);
  console.log("register function:", typeof authController.register);
} catch (error) {
  console.error("Error importing authController:", error.message);
  console.error("Stack:", error.stack);
}

console.log("\nTesting auth middleware import...");

try {
  const authMiddleware = require('./src/middleware/auth');
  console.log("auth middleware imported:", Object.keys(authMiddleware));
  console.log("protect function:", typeof authMiddleware.protect);
} catch (error) {
  console.error("Error importing auth middleware:", error.message);
  console.error("Stack:", error.stack);
}

console.log("\nTesting User model import...");

try {
  const User = require('./src/models/User');
  console.log("User model imported:", typeof User);
} catch (error) {
  console.error("Error importing User model:", error.message);
  console.error("Stack:", error.stack);
}