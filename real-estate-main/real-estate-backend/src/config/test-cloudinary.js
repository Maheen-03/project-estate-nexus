console.log("Testing cloudinary import...");
try {
  const cloudinary = require('cloudinary');
  console.log("Cloudinary imported:", Object.keys(cloudinary));
} catch (error) {
  console.error("Cloudinary import error:", error.message);
}