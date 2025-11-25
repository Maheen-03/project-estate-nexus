// src/controllers/chatController.js - Chat functionality

// Imports that ARE safe to keep at the top:
const { emitToUser, emitToConversation } = require("../config/socket");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../config/cloudinary");
const fs = require("fs").promises;
const Notification = require("../models/Notification"); // NOTE: Keeping Notification here if it's not part of the primary cycle

// Load Mongoose models locally inside each function to break circular dependencies.

/**
 * @desc    Start a new conversation or get existing one
 * @route   POST /api/chat/conversations
 * @access  Private
 */
const createOrGetConversation = async (req, res, next) => {
  // CRITICAL FIX: Load models locally
  const Conversation = require("../models/Conversation");
  const Property = require("../models/Property");

  try {
    const { propertyId } = req.body;
    const buyerId = req.user.id;

    // Check if property exists
    const property = await Property.findById(propertyId).populate(
      "agent",
      "name email avatar"
    );

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    const sellerId = property.agent._id;

    // Prevent seller from chatting with themselves
    if (buyerId === sellerId.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot start conversation with yourself",
      });
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      property: propertyId,
      "participants.user": { $all: [buyerId, sellerId] },
    })
      .populate("participants.user", "name email avatar")
      .populate("property", "title images price address");

    // If conversation exists, return it
    if (conversation) {
      return res.status(200).json({
        success: true,
        data: { conversation },
        isNew: false,
      });
    }

    // Create new conversation
    conversation = await Conversation.create({
      property: propertyId,
      participants: [
        { user: buyerId, role: "buyer" },
        { user: sellerId, role: "seller" },
      ],
      status: "active",
    });

    // Populate the new conversation
    conversation = await Conversation.findById(conversation._id)
      .populate("participants.user", "name email avatar")
      .populate("property", "title images price address");

    // Create notification for seller
    await Notification.create({
      recipient: sellerId,
      sender: buyerId,
      type: "new_conversation",
      reference: {
        conversation: conversation._id,
        property: propertyId,
      },
      title: "New Property Inquiry",
      body: `${req.user.name} started a conversation about ${property.title}`,
    });

    // Emit real-time notification to seller if online
    emitToUser(sellerId.toString(), "notification:new", {
      type: "new_conversation",
      conversation: conversation,
      message: `New inquiry about ${property.title}`,
    });

    res.status(201).json({
      success: true,
      message: "Conversation created successfully",
      data: { conversation },
      isNew: true,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all conversations for logged-in user
 * @route   GET /api/chat/conversations
 * @access  Private
 */
const getConversations = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Conversation = require("../models/Conversation");

  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, status = "active" } = req.query;

    const query = {
      "participants.user": userId,
      status: status,
    };

    const conversations = await Conversation.find(query)
      .populate("participants.user", "name email avatar")
      .populate("property", "title images price address status")
      .populate("lastMessage.sender", "name avatar")
      .sort({ "lastMessage.timestamp": -1, updatedAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    // Add unread count for each conversation
    const conversationsWithUnread = conversations.map((conv) => {
      const participant = conv.participants.find(
        (p) => p.user._id.toString() === userId
      );

      return {
        ...conv,
        unreadCount: participant ? participant.unreadCount : 0,
        otherParticipant: conv.participants.find(
          (p) => p.user._id.toString() !== userId
        )?.user,
      };
    });

    const totalConversations = await Conversation.countDocuments(query);

    res.status(200).json({
      success: true,
      count: conversations.length,
      data: {
        conversations: conversationsWithUnread,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalConversations / parseInt(limit)),
          totalConversations,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single conversation details
 * @route   GET /api/chat/conversations/:id
 * @access  Private
 */
const getConversation = async (req, res, next) => {
  // CRITICAL FIX: Load models locally
  const Conversation = require("../models/Conversation");

  try {
    const { id } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findOne({
      _id: id,
      "participants.user": userId,
    })
      .populate("participants.user", "name email avatar phone")
      .populate("property", "title images price address features agent status");

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // Mark conversation as read for this user
    await conversation.markAsRead(userId);

    // Get other participant
    const otherParticipant = conversation.participants.find(
      (p) => p.user._id.toString() !== userId
    );

    res.status(200).json({
      success: true,
      data: {
        conversation,
        otherParticipant: otherParticipant?.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send a message in conversation
 * @route   POST /api/chat/conversations/:id/messages
 * @access  Private
 */
const sendMessage = async (req, res, next) => {
  // CRITICAL FIX: Load models locally
  const Conversation = require("../models/Conversation");
  const Message = require("../models/Message");

  try {
    const { id: conversationId } = req.params;
    const { text, type = "text", replyTo } = req.body;
    const senderId = req.user.id;

    // Verify conversation exists and user is participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      "participants.user": senderId,
    }).populate("participants.user", "name email avatar");

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // Create message object
    const messageData = {
      conversation: conversationId,
      sender: senderId,
      type: type,
      content: {},
    };

    // Handle different message types
    if (type === "text") {
      if (!text || text.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: "Message text cannot be empty",
        });
      }
      messageData.content.text = text.trim();
    }

    // Handle file upload (image/file)
    if (req.file && (type === "image" || type === "file")) {
      const uploadResult = await uploadToCloudinary(
        req.file.path,
        "chat-files"
      );

      if (!uploadResult.success) {
        return res.status(500).json({
          success: false,
          message: "Error uploading file",
        });
      }

      messageData.content.file = {
        url: uploadResult.url,
        publicId: uploadResult.publicId,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      };

      // Add caption if provided with image/file
      if (text) {
        messageData.content.text = text.trim();
      }

      // Delete temporary file
      await fs.unlink(req.file.path);
    }

    // Handle reply to message
    if (replyTo) {
      messageData.replyTo = replyTo;
    }

    // Create message
    const message = await Message.create(messageData);

    // Populate message
    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "name email avatar")
      .populate("replyTo", "content.text sender");

    // Update conversation's last message
    conversation.lastMessage = {
      text: type === "text" ? text : type === "image" ? "📷 Image" : "📎 File",
      sender: senderId,
      timestamp: message.createdAt,
      type: type,
    };

    // Increment unread count for other participant
    await conversation.incrementUnread(senderId);

    await conversation.save();

    // Get other participant
    const otherParticipant = conversation.participants.find(
      (p) => p.user._id.toString() !== senderId
    );

    // Emit message to conversation room (real-time)
    emitToConversation(conversationId, "message:new", {
      message: populatedMessage,
      conversation: {
        id: conversation._id,
        lastMessage: conversation.lastMessage,
      },
    });

    // Create notification for other participant
    if (otherParticipant) {
      const Notification = require("../models/Notification"); // Load Notification model
      const notification = await Notification.create({
        recipient: otherParticipant.user._id,
        sender: senderId,
        type: "new_message",
        reference: {
          conversation: conversationId,
          message: message._id,
          property: conversation.property,
        },
        title: `New message from ${req.user.name}`,
        body: type === "text" ? text.substring(0, 100) : `Sent a ${type}`,
      });

      // Emit notification if user is online
      emitToUser(otherParticipant.user._id.toString(), "notification:new", {
        type: "new_message",
        notification,
        message: populatedMessage,
      });
    }

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: { message: populatedMessage },
    });
  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error("Error deleting temporary file:", unlinkError);
      }
    }
    next(error);
  }
};

/**
 * @desc    Get messages in a conversation
 * @route   GET /api/chat/conversations/:id/messages
 * @access  Private
 */
const getMessages = async (req, res, next) => {
  // CRITICAL FIX: Load models locally
  const Conversation = require("../models/Conversation");
  const Message = require("../models/Message");

  try {
    const { id: conversationId } = req.params;
    const { page = 1, limit = 50, before } = req.query;
    const userId = req.user.id;

    // Verify user is participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      "participants.user": userId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // Get messages with pagination
    const messages = await Message.getMessages(conversationId, {
      page: parseInt(page),
      limit: parseInt(limit),
      before: before,
    });

    // Mark messages as read
    await Promise.all(
      messages.map((msg) => {
        if (msg.sender._id.toString() !== userId && msg.status !== "read") {
          return Message.findById(msg._id).then((message) => {
            if (message) return message.markAsRead(userId);
          });
        }
      })
    );

    // Mark conversation as read
    await conversation.markAsRead(userId);

    const totalMessages = await Message.countDocuments({
      conversation: conversationId,
      isDeleted: false,
    });

    res.status(200).json({
      success: true,
      count: messages.length,
      data: {
        messages,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalMessages / parseInt(limit)),
          totalMessages,
          hasMore: messages.length === parseInt(limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark messages as read
 * @route   PUT /api/chat/conversations/:id/read
 * @access  Private
 */
const markMessagesAsRead = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Conversation = require("../models/Conversation");
  const Message = require("../models/Message");

  try {
    const { id: conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      "participants.user": userId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // Mark all unread messages as read
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: userId },
        status: { $ne: "read" },
      },
      {
        $set: { status: "read" },
        $push: {
          readBy: {
            user: userId,
            readAt: new Date(),
          },
        },
      }
    );

    // Mark conversation as read
    await conversation.markAsRead(userId);

    // Emit read receipt to other participant
    const otherParticipant = conversation.participants.find(
      (p) => p.user._id.toString() !== userId
    );

    if (otherParticipant) {
      emitToUser(otherParticipant.user._id.toString(), "messages:read", {
        conversationId,
        readBy: userId,
      });
    }

    res.status(200).json({
      success: true,
      message: "Messages marked as read",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a message
 * @route   DELETE /api/chat/messages/:id
 * @access  Private
 */
const deleteMessage = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Message = require("../models/Message");

  try {
    const { id: messageId } = req.params;
    const { deleteForEveryone = false } = req.body;
    const userId = req.user.id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    // Check if user is the sender
    if (message.sender.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own messages",
      });
    }

    if (deleteForEveryone) {
      // Hard delete - mark as deleted for everyone
      message.isDeleted = true;
      message.content = { text: "This message was deleted" };
      await message.save();

      // Emit deletion to conversation
      emitToConversation(message.conversation.toString(), "message:deleted", {
        messageId: message._id,
        conversationId: message.conversation,
      });
    } else {
      // Soft delete - only for this user
      message.deletedFor.push(userId);
      await message.save();
    }

    res.status(200).json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Archive a conversation
 * @route   PUT /api/chat/conversations/:id/archive
 * @access  Private
 */
const archiveConversation = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Conversation = require("../models/Conversation");

  try {
    const { id: conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      "participants.user": userId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    conversation.status = "archived";
    await conversation.save();

    res.status(200).json({
      success: true,
      message: "Conversation archived successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get unread message count
 * @route   GET /api/chat/unread-count
 * @access  Private
 */
const getUnreadCount = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Conversation = require("../models/Conversation");

  try {
    const userId = req.user.id;

    const conversations = await Conversation.find({
      "participants.user": userId,
      status: "active",
    }).select("participants");

    let totalUnread = 0;
    conversations.forEach((conv) => {
      const participant = conv.participants.find(
        (p) => p.user.toString() === userId
      );
      if (participant) {
        totalUnread += participant.unreadCount;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        unreadCount: totalUnread,
        conversationsWithUnread: conversations.filter((conv) => {
          const participant = conv.participants.find(
            (p) => p.user.toString() === userId
          );
          return participant && participant.unreadCount > 0;
        }).length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get notifications
 * @route   GET /api/chat/notifications
 * @access  Private
 */
const getNotifications = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Notification = require("../models/Notification");

  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, isRead } = req.query;

    const query = { recipient: userId };
    if (isRead !== undefined) {
      query.isRead = isRead === "true";
    }

    const notifications = await Notification.find(query)
      .populate("sender", "name avatar")
      .populate("reference.conversation")
      .populate("reference.property", "title images")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    const totalNotifications = await Notification.countDocuments(query);
    const unreadCount = await Notification.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      count: notifications.length,
      data: {
        notifications,
        unreadCount,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalNotifications / parseInt(limit)),
          totalNotifications,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark notification as read
 * @route   PUT /api/chat/notifications/:id/read
 * @access  Private
 */
const markNotificationAsRead = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Notification = require("../models/Notification");

  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOne({
      _id: id,
      recipient: userId,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    await notification.markAsRead();

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all notifications as read
 * @route   PUT /api/chat/notifications/read-all
 * @access  Private
 */
const markAllNotificationsAsRead = async (req, res, next) => {
  // CRITICAL FIX: Load model locally
  const Notification = require("../models/Notification");

  try {
    const userId = req.user.id;
    await Notification.markAllAsRead(userId);

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
