const express = require("express");
const axios = require("axios");
const router = express.Router();

router.get("/reverse-geocode", async (req, res) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: "Latitude and Longitude are required.",
      });
    }

    const API_KEY = process.env.OPENCAGE_API_KEY;

    // ✅ OpenCage Reverse Geocoding API
    const response = await axios.get(
      `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${API_KEY}`
    );

    const data = response.data;

    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      const components = result.components || {};

      res.status(200).json({
        success: true,
        data: {
          street:
            components.road ||
            components.residential ||
            components.neighbourhood ||
            "",
          city: components.city || components.town || components.village || "",
          state: components.state || "",
          country: components.country || "",
          zipCode: components.postcode || "",
          lat: parseFloat(lat),
          lng: parseFloat(lng),
        },
      });
    } else {
      res.status(404).json({
        success: false,
        message: "No address found for the given coordinates.",
      });
    }
  } catch (error) {
    console.error(
      "Reverse Geocoding Error:",
      error.response?.data || error.message
    );
    res.status(500).json({
      success: false,
      message: "Server error during reverse geocoding.",
    });
  }
});

module.exports = router;
