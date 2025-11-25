const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please provide a property title"],
      trim: true,
      maxlength: [100, "Title cannot be more than 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Please provide a property description"],
      maxlength: [2000, "Description cannot be more than 2000 characters"],
    },
    price: {
      type: Number,
      required: [true, "Please provide a price"],
      min: [0, "Price cannot be negative"],
    },
    currency: {
      type: String,
      default: "USD",
      enum: ["USD", "EUR", "GBP", "PKR", "INR"],
    },
    type: {
      type: String,
      required: [true, "Please specify property type"],
      enum: [
        "House",
        "Apartment",
        "Condo",
        "Villa",
        "Townhouse",
        "Land",
        "Commercial",
        "Office",
        "Other",
      ],
    },
    status: {
      type: String,
      enum: ["available", "sold", "rented", "pending"],
      default: "available",
    },
    address: {
      street: {
        type: String,
        required: [true, "Please provide street address"],
      },
      city: {
        type: String,
        required: [true, "Please provide city"],
      },
      state: {
        type: String,
        required: [true, "Please provide state"],
      },
      zipCode: {
        type: String,
        required: false,
      },
      country: {
        type: String,
        required: [true, "Please provide country"],
        default: "United States",
      },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        required: [true, "Please provide coordinates [longitude, latitude]"],
      },
    },
    features: {
      bedrooms: {
        type: Number,
        required: [true, "Please provide number of bedrooms"],
        min: [0, "Bedrooms cannot be negative"],
      },
      bathrooms: {
        type: Number,
        required: [true, "Please provide number of bathrooms"],
        min: [0, "Bathrooms cannot be negative"],
      },
      sqft: {
        type: Number,
        required: [true, "Please provide square footage"],
        min: [1, "Square footage must be at least 1"],
      },
      lotSize: {
        type: Number,
        min: [0, "Lot size cannot be negative"],
      },
      yearBuilt: {
        type: Number,
        min: [1800, "Year built seems too old"],
        max: [
          new Date().getFullYear() + 2,
          "Year built cannot be in the future",
        ],
      },
      parkingSpaces: {
        type: Number,
        default: 0,
        min: [0, "Parking spaces cannot be negative"],
      },
    },
    amenities: [
      {
        type: String,
        trim: true,
      },
    ],
    images: [
      {
        url: {
          type: String,
          required: true,
        },
        publicId: {
          type: String,
          required: true,
        },
        caption: String,
        isPrimary: {
          type: Boolean,
          default: false,
        },
      },
    ],
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Property must have an agent"],
    },
    views: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better query performance
propertySchema.index({ location: "2dsphere" }); // For geospatial queries
propertySchema.index({ price: 1 });
propertySchema.index({ type: 1 });
propertySchema.index({ status: 1 });
propertySchema.index({ agent: 1 });
propertySchema.index({ createdAt: -1 });
propertySchema.index({ "address.city": 1 });
propertySchema.index({ "features.bedrooms": 1 });
propertySchema.index({ "features.bathrooms": 1 });

// Virtual for full address
propertySchema.virtual("fullAddress").get(function () {
  const { street, city, state, zipCode, country } = this.address;

  // Conditionally adds the zipCode if it exists.
  const zipPart = zipCode ? `${zipCode},` : "";

  return `${street}, ${city}, ${state} ${zipPart} ${country}`;
});

// Virtual for primary image
propertySchema.virtual("primaryImage").get(function () {
  const primaryImg = this.images.find((img) => img.isPrimary);
  return primaryImg || this.images[0] || null;
});

// Virtual for average rating (will be calculated from reviews)
propertySchema.virtual("averageRating", {
  ref: "Review",
  localField: "_id",
  foreignField: "property",
  justOne: false,
});

// Virtual for review count
propertySchema.virtual("reviewCount", {
  ref: "Review",
  localField: "_id",
  foreignField: "property",
  count: true,
});

// Middleware to increment views
propertySchema.methods.incrementViews = async function () {
  this.views += 1;
  return await this.save();
};

// Static method to get properties near a location
propertySchema.statics.getPropertiesNear = function (
  longitude,
  latitude,
  distance = 10
) {
  return this.find({
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
        $maxDistance: distance * 1000, // Convert km to meters
      },
    },
  });
};

// Pre-save middleware to ensure only one primary image
propertySchema.pre("save", function (next) {
  if (this.images && this.images.length > 0) {
    let hasPrimary = false;
    this.images.forEach((img, index) => {
      if (img.isPrimary && !hasPrimary) {
        hasPrimary = true;
      } else if (img.isPrimary && hasPrimary) {
        img.isPrimary = false;
      }
    });

    // If no primary image is set, make the first one primary
    if (!hasPrimary && this.images.length > 0) {
      this.images[0].isPrimary = true;
    }
  }
  next();
});

module.exports = mongoose.model("Property", propertySchema);
