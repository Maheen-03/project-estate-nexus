const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");

// Import routes
const authRoutes = require("./routes/auth");
const propertyRoutes = require("./routes/properties");
const reviewRoutes = require("./routes/reviews");
const chatRoutes = require("./routes/chat");
const recommendationRoutes = require("./routes/recommendations");

// --- NEW: Import the geocoding router ---
const geocodingRoutes = require("./routes/geocoding");

// Import middleware
const { errorHandler, notFound } = require("./middleware/error");

const app = express();

// Trust proxy (important for rate limiting behind proxies like nginx)
app.set("trust proxy", 1);

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true); // Allow curl / mobile apps
    const allowedOrigins = [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ];
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX_REQUESTS || 100,
  message: { error: "Too many requests from this IP, please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", limiter);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// HTTP request logger
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Static files (for uploaded images if storing locally)
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running!",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// Add these logs before using the routes
console.log("authRoutes:", authRoutes);
console.log("propertyRoutes:", propertyRoutes);
console.log("reviewRoutes:", reviewRoutes);
console.log("Type of reviewRoutes:", typeof reviewRoutes);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/chat", chatRoutes);

// --- NEW: Add the geocoding route ---
app.use("/api", geocodingRoutes);

// Welcome route
app.get("/api", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Real Estate API! 🏠",
    version: "1.0.0",
    documentation: "/api/docs",
    endpoints: {
      auth: "/api/auth",
      properties: "/api/properties",
      reviews: "/api/reviews",
    },
  });
});

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
