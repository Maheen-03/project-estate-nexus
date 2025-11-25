console.log("Testing Property model import...");
try {
  const Property = require('./src/models/Property');
  console.log("Property model imported:", typeof Property);
} catch (error) {
  console.error("Error importing Property model:", error.message);
}

console.log("\nTesting propertyController import...");
try {
  const propertyController = require('./src/controllers/propertyController');
  console.log("propertyController imported:", Object.keys(propertyController));
  console.log("getProperties:", typeof propertyController.getProperties);
  console.log("getProperty:", typeof propertyController.getProperty);
  console.log("createProperty:", typeof propertyController.createProperty);
  console.log("updateProperty:", typeof propertyController.updateProperty);
  console.log("deleteProperty:", typeof propertyController.deleteProperty);
} catch (error) {
  console.error("Error importing propertyController:", error.message);
  console.error("Stack:", error.stack);
}