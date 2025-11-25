// src/routes/chat.js - Chat routes
const express = require("express");
const {
  createOrGetConversation,
  getConversations,
  getConversation,
  sendMessage,
  getMessages,
  markMessagesAsRead,
  deleteMessage,
  archiveConversation,
  getUnreadCount,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} = require("../controllers/chatController");

const { protect } = require("../middleware/auth");
const { uploadSingle, handleUploadError } = require("../middleware/upload");
const { body, param } = require("express-validator");
const { handleValidationErrors } = require("../middleware/validation");

const router = express.Router();

// All routes require authentication
router.use(protect);

// Conversation routes
router.post(
  "/conversations",
  [
    body("propertyId").isMongoId().withMessage("Invalid property ID"),
    handleValidationErrors,
  ],
  createOrGetConversation
);

router.get("/conversations", getConversations);

router.get(
  "/conversations/:id",
  [
    param("id").isMongoId().withMessage("Invalid conversation ID"),
    handleValidationErrors,
  ],
  getConversation
);

router.put(
  "/conversations/:id/read",
  [
    param("id").isMongoId().withMessage("Invalid conversation ID"),
    handleValidationErrors,
  ],
  markMessagesAsRead
);

router.put(
  "/conversations/:id/archive",
  [
    param("id").isMongoId().withMessage("Invalid conversation ID"),
    handleValidationErrors,
  ],
  archiveConversation
);

// Message routes
router.post(
  "/conversations/:id/messages",
  uploadSingle,
  handleUploadError,
  [
    param("id").isMongoId().withMessage("Invalid conversation ID"),
    handleValidationErrors,
  ],
  sendMessage
);

router.get(
  "/conversations/:id/messages",
  [
    param("id").isMongoId().withMessage("Invalid conversation ID"),
    handleValidationErrors,
  ],
  getMessages
);

router.delete(
  "/messages/:id",
  [
    param("id").isMongoId().withMessage("Invalid message ID"),
    handleValidationErrors,
  ],
  deleteMessage
);

// Notification routes
router.get("/notifications", getNotifications);

router.put(
  "/notifications/:id/read",
  [
    param("id").isMongoId().withMessage("Invalid notification ID"),
    handleValidationErrors,
  ],
  markNotificationAsRead
);

router.put("/notifications/read-all", markAllNotificationsAsRead);

// Unread count
router.get("/unread-count", getUnreadCount);

module.exports = router;
