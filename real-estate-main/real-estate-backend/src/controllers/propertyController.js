// propertyController.js

// --- Imports needed only at the top level ---
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../config/cloudinary");
const fs = require("fs").promises;

// NOTE: Mongoose models (Property, Conversation, Message) are required locally within each function.

/**
 * @desc    Get all properties with filtering, sorting, pagination
 * @route   GET /api/properties
 * @access  Public
 */
const getProperties = async (req, res, next) => {
  const Property = require("../models/Property");

  try {
    const {
      page = 1,
      limit = 12,
      type,
      minPrice,
      maxPrice,
      bedrooms,
      bathrooms,
      city,
      state,
      sortBy = "createdAt",
      order = "desc",
      search,
      featured,
    } = req.query;

    // Build filter object
    const filter = { isActive: true };

    if (type) filter.type = type;
    if (city) filter["address.city"] = new RegExp(city, "i");
    if (state) filter["address.state"] = new RegExp(state, "i");
    if (bedrooms) filter["features.bedrooms"] = { $gte: parseInt(bedrooms) };
    if (bathrooms)
      filter["features.bathrooms"] = { $gte: parseFloat(bathrooms) };
    if (featured) filter.isFeatured = featured === "true";

    // Price range filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseInt(minPrice);
      if (maxPrice) filter.price.$lte = parseInt(maxPrice);
    }

    // Search filter (title and description)
    if (search) {
      filter.$or = [
        { title: new RegExp(search, "i") },
        { description: new RegExp(search, "i") },
      ];
    }

    // Sorting
    const sortOrder = order === "asc" ? 1 : -1;
    const sortObject = { [sortBy]: sortOrder };

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    // Execute query
    const properties = await Property.find(filter)
      .sort(sortObject)
      .skip(skip)
      .limit(limitNum)
      .populate("agent", "name email phone avatar")
      .lean();

    // Get total count for pagination
    const totalProperties = await Property.countDocuments(filter);
    const totalPages = Math.ceil(totalProperties / limitNum);

    res.status(200).json({
      success: true,
      data: {
        properties,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalProperties,
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1,
        },
        filters: {
          type,
          minPrice,
          maxPrice,
          bedrooms,
          bathrooms,
          city,
          state,
          search,
          featured,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single property by ID
 * @route   GET /api/properties/:id
 * @access  Public
 */
const getProperty = async (req, res, next) => {
  const Property = require("../models/Property");

  try {
    const property = await Property.findById(req.params.id)
      .populate("agent", "name email phone avatar address")
      .lean();

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    if (!property.isActive) {
      return res.status(404).json({
        message: "Property is no longer available",
      });
    }

    // Increment views (create non-lean document for method access)
    const propertyDoc = await Property.findById(req.params.id);
    if (propertyDoc) {
      await propertyDoc.incrementViews();
    }

    res.status(200).json({
      success: true,
      data: {
        property: {
          ...property,
          views: property.views + 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new property
 * @route   POST /api/properties
 * @access  Private (Agent/Admin)
 */
const createProperty = async (req, res, next) => {
  const Property = require("../models/Property");

  try {
    // Add user as the agent
    req.body.agent = req.user.id;

    // Convert coordinate strings to numbers
    if (req.body.location && Array.isArray(req.body.location.coordinates)) {
      req.body.location.coordinates = req.body.location.coordinates.map(Number);
    }

    // Handle image uploads (existing logic)
    const imageUrls = [];

    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        const uploadResult = await uploadToCloudinary(file.path, "properties");

        if (uploadResult.success) {
          imageUrls.push({
            url: uploadResult.url,
            publicId: uploadResult.publicId,
            isPrimary: i === 0,
          });
        }

        // Delete temporary file
        await fs.unlink(file.path);
      }
    }

    if (imageUrls.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one property image is required",
      });
    }

    // Add images to property data
    req.body.images = imageUrls;

    // Handle location parsing if sent as JSON string in form-data
    if (req.body.location && typeof req.body.location === "string") {
      try {
        req.body.location = JSON.parse(req.body.location);
      } catch (err) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid location format. Must be JSON with type & coordinates",
        });
      }
    }

    // Ensure coordinates are numbers
    if (req.body.location && Array.isArray(req.body.location.coordinates)) {
      req.body.location.coordinates = req.body.location.coordinates.map(Number);
    }

    const property = await Property.create(req.body);

    // Populate agent information
    await property.populate("agent", "name email phone");

    res.status(201).json({
      success: true,
      message: "Property created successfully",
      data: {
        property,
      },
    });
  } catch (error) {
    // Clean up uploaded files if error occurs
    if (req.files) {
      for (const file of req.files) {
        try {
          await fs.unlink(file.path);
        } catch (unlinkError) {
          console.error("Error deleting temporary file:", unlinkError);
        }
      }
    }
    next(error);
  }
};

/**
 * @desc    Update property
 * @route   PUT /api/properties/:id
 * @access  Private (Owner/Admin)
 */
const updateProperty = async (req, res, next) => {
  const Property = require("../models/Property");

  try {
    let property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    // Check ownership (only property owner or admin can update)
    if (
      property.agent.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this property",
      });
    }

    // Handle new image uploads (existing logic)
    if (req.files && req.files.length > 0) {
      const newImages = [];

      for (const file of req.files) {
        const uploadResult = await uploadToCloudinary(file.path, "properties");

        if (uploadResult.success) {
          newImages.push({
            url: uploadResult.url,
            publicId: uploadResult.publicId,
            isPrimary: false,
          });
        }

        await fs.unlink(file.path);
      }

      // Add new images to existing ones
      req.body.images = [...property.images, ...newImages];
    }

    property = await Property.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("agent", "name email phone");

    res.status(200).json({
      success: true,
      message: "Property updated successfully",
      data: {
        property,
      },
    });
  } catch (error) {
    if (req.files) {
      for (const file of req.files) {
        try {
          await fs.unlink(file.path);
        } catch (unlinkError) {
          console.error("Error deleting temporary file:", unlinkError);
        }
      }
    }
    next(error);
  }
};

/**
 * @desc    Delete property
 * @route   DELETE /api/properties/:id
 * @access  Private (Owner/Admin)
 */
const deleteProperty = async (req, res, next) => {
  // CRITICAL FIX: Load ALL required models inside the function
  const Property = require("../models/Property");
  const Conversation = require("../models/Conversation");
  const Message = require("../models/Message");

  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    // Check ownership
    if (
      property.agent.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this property",
      });
    }

    // ----------------------------------------------------
    // ✅ CASCADE DELETE CHAT DATA
    // ----------------------------------------------------

    // 1. Find all conversations related to this property
    const conversationsToDelete = await Conversation.find({
      property: req.params.id,
    });
    const conversationIds = conversationsToDelete.map((conv) => conv._id);

    if (conversationIds.length > 0) {
      // 2. Delete all messages associated with those conversations
      await Message.deleteMany({ conversation: { $in: conversationIds } });

      // 3. Delete the conversations themselves
      await Conversation.deleteMany({ _id: { $in: conversationIds } });
      console.log(
        `Successfully deleted ${conversationIds.length} conversations and messages for property ${req.params.id}`
      );
    }

    // ----------------------------------------------------

    // Delete images from Cloudinary
    if (property.images && property.images.length > 0) {
      for (const image of property.images) {
        if (image.publicId) {
          await deleteFromCloudinary(image.publicId);
        }
      }
    }

    await Property.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Property and associated chat data deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete property image
 * @route   DELETE /api/properties/:id/images/:imageId
 * @access  Private (Owner/Admin)
 */
const deletePropertyImage = async (req, res, next) => {
  const Property = require("../models/Property"); // CRITICAL FIX: Load model inside function

  try {
    const { id, imageId } = req.params;

    const property = await Property.findById(id);

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    // Check ownership
    if (
      property.agent.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to modify this property",
      });
    }

    // Find image to delete
    const imageIndex = property.images.findIndex(
      (img) => img._id.toString() === imageId
    );

    if (imageIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Image not found",
      });
    }

    // Don't allow deletion if it's the only image
    if (property.images.length === 1) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete the last image. Property must have at least one image.",
      });
    }

    const imageToDelete = property.images[imageIndex];

    // Delete from Cloudinary
    if (imageToDelete.publicId) {
      await deleteFromCloudinary(imageToDelete.publicId);
    }

    // Remove image from array
    property.images.splice(imageIndex, 1);

    // If deleted image was primary, make first image primary
    if (imageToDelete.isPrimary && property.images.length > 0) {
      property.images[0].isPrimary = true;
    }

    await property.save();

    res.status(200).json({
      success: true,
      message: "Image deleted successfully",
      data: {
        property,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get properties near location
 * @route   GET /api/properties/near/:longitude/:latitude
 * @access  Public
 */
const getPropertiesNear = async (req, res, next) => {
  const Property = require("../models/Property"); // CRITICAL FIX: Load model inside function

  try {
    const { longitude, latitude } = req.params;
    const { distance = 10, limit = 20 } = req.query;

    const properties = await Property.find({
      isActive: true,
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: distance * 1000, // Convert km to meters
        },
      },
    })
      .limit(parseInt(limit))
      .populate("agent", "name email phone");

    res.status(200).json({
      success: true,
      count: properties.length,
      data: {
        properties,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's properties
 * @route   GET /api/properties/my-properties
 * @access  Private
 */
const getMyProperties = async (req, res, next) => {
  const Property = require("../models/Property"); // CRITICAL FIX: Load model inside function

  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const properties = await Property.find({ agent: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalProperties = await Property.countDocuments({
      agent: req.user.id,
    });

    res.status(200).json({
      success: true,
      count: properties.length,
      data: {
        properties,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalProperties / parseInt(limit)),
          totalProperties,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

console.log("propertyController about to export...");

module.exports = {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  deletePropertyImage,
  getPropertiesNear,
  getMyProperties,
};
