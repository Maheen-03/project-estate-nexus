// src/models/Conversation.js
const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['buyer', 'seller'],
      required: true
    },
    lastRead: {
      type: Date,
      default: Date.now
    },
    unreadCount: {
      type: Number,
      default: 0
    }
  }],
  
  lastMessage: {
    text: String,
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: Date,
    type: {
      type: String,
      enum: ['text', 'image', 'file'],
      default: 'text'
    }
  },
  
  status: {
    type: String,
    enum: ['active', 'archived', 'blocked'],
    default: 'active'
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
conversationSchema.index({ 'participants.user': 1 });
conversationSchema.index({ property: 1 });
conversationSchema.index({ 'lastMessage.timestamp': -1 });

// Method to get unread count for a specific user
conversationSchema.methods.getUnreadCount = function(userId) {
  const participant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  return participant ? participant.unreadCount : 0;
};

// Method to mark messages as read
conversationSchema.methods.markAsRead = async function(userId) {
  const participant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (participant) {
    participant.lastRead = new Date();
    participant.unreadCount = 0;
    await this.save();
  }
};

// Method to increment unread count for other participant
conversationSchema.methods.incrementUnread = async function(senderId) {
  this.participants.forEach(participant => {
    if (participant.user.toString() !== senderId.toString()) {
      participant.unreadCount += 1;
    }
  });
  await this.save();
};

module.exports = mongoose.model('Conversation', conversationSchema);