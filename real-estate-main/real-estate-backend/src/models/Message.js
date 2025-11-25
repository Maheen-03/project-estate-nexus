// src/models/Message.js
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },
  
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'system'],
    default: 'text'
  },
  
  content: {
    text: {
      type: String,
      maxlength: 5000
    },
    
    file: {
      url: String,
      publicId: String,
      filename: String,
      mimetype: String,
      size: Number
    }
  },
  
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent'
  },
  
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  
  isDeleted: {
    type: Boolean,
    default: false
  },
  
  deletedFor: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes
messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ status: 1 });

// Method to mark message as read
messageSchema.methods.markAsRead = async function(userId) {
  if (this.status !== 'read' && this.sender.toString() !== userId.toString()) {
    this.status = 'read';
    
    const alreadyRead = this.readBy.some(
      r => r.user.toString() === userId.toString()
    );
    
    if (!alreadyRead) {
      this.readBy.push({
        user: userId,
        readAt: new Date()
      });
    }
    
    await this.save();
  }
};

// Static method to get messages with pagination
messageSchema.statics.getMessages = async function(conversationId, options = {}) {
  const {
    page = 1,
    limit = 50,
    before = null
  } = options;

  const query = {
    conversation: conversationId,
    isDeleted: false
  };

  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }

  const messages = await this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip((page - 1) * limit)
    .populate('sender', 'name avatar email')
    .populate('replyTo', 'content.text sender')
    .lean();

  return messages.reverse();
};

module.exports = mongoose.model('Message', messageSchema);