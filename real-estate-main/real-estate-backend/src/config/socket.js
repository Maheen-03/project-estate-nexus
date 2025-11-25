// src/config/socket.js - Socket.IO Configuration
const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store online users: { userId: socketId }
const onlineUsers = new Map();

/**
 * Initialize Socket.IO server
 * @param {Object} server - HTTP server instance
 * @returns {Object} - Socket.IO instance
 */
const initializeSocket = (server) => {
  const io = socketIO(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    },
    pingTimeout: 60000, // 60 seconds
    pingInterval: 25000 // 25 seconds
  });

  // Middleware to authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      // Verify JWT token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from database
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      // Attach user to socket
      socket.userId = user._id.toString();
      socket.user = user;
      
      next();
    } catch (error) {
      console.error('Socket authentication error:', error.message);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  // Handle socket connections
  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.user.name} (${socket.userId})`);
    
    // Add user to online users
    onlineUsers.set(socket.userId, socket.id);
    
    // Notify others that user is online
    socket.broadcast.emit('user:online', {
      userId: socket.userId,
      user: {
        id: socket.user._id,
        name: socket.user.name,
        avatar: socket.user.avatar
      }
    });

    // Join user's personal room for private messages
    socket.join(`user:${socket.userId}`);

    // Send online users list to the connected user
    socket.emit('users:online', Array.from(onlineUsers.keys()));

    // User joins a conversation room
    socket.on('conversation:join', (conversationId) => {
      socket.join(`conversation:${conversationId}`);
      console.log(`User ${socket.user.name} joined conversation: ${conversationId}`);
    });

    // User leaves a conversation room
    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
      console.log(`User ${socket.user.name} left conversation: ${conversationId}`);
    });

    // User is typing indicator
    socket.on('typing:start', (data) => {
      const { conversationId } = data;
      socket.to(`conversation:${conversationId}`).emit('typing:start', {
        conversationId,
        userId: socket.userId,
        user: {
          name: socket.user.name
        }
      });
    });

    // User stopped typing
    socket.on('typing:stop', (data) => {
      const { conversationId } = data;
      socket.to(`conversation:${conversationId}`).emit('typing:stop', {
        conversationId,
        userId: socket.userId
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.user.name} (${socket.userId})`);
      
      // Remove from online users
      onlineUsers.delete(socket.userId);
      
      // Notify others that user is offline
      socket.broadcast.emit('user:offline', {
        userId: socket.userId
      });
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  return io;
};

/**
 * Get Socket.IO instance
 * @returns {Object} - Socket.IO instance
 */
let ioInstance = null;

const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.IO not initialized. Call initializeSocket first.');
  }
  return ioInstance;
};

const setIO = (io) => {
  ioInstance = io;
};

/**
 * Check if user is online
 * @param {string} userId - User ID to check
 * @returns {boolean} - True if user is online
 */
const isUserOnline = (userId) => {
  return onlineUsers.has(userId);
};

/**
 * Get socket ID for a user
 * @param {string} userId - User ID
 * @returns {string|null} - Socket ID or null
 */
const getUserSocketId = (userId) => {
  return onlineUsers.get(userId) || null;
};

/**
 * Get all online users
 * @returns {Array} - Array of online user IDs
 */
const getOnlineUsers = () => {
  return Array.from(onlineUsers.keys());
};

/**
 * Emit event to specific user
 * @param {string} userId - User ID to emit to
 * @param {string} event - Event name
 * @param {Object} data - Data to send
 */
const emitToUser = (userId, event, data) => {
  const io = getIO();
  const socketId = getUserSocketId(userId);
  
  if (socketId) {
    io.to(socketId).emit(event, data);
  }
};

/**
 * Emit event to conversation room
 * @param {string} conversationId - Conversation ID
 * @param {string} event - Event name
 * @param {Object} data - Data to send
 */
const emitToConversation = (conversationId, event, data) => {
  const io = getIO();
  io.to(`conversation:${conversationId}`).emit(event, data);
};

module.exports = {
  initializeSocket,
  getIO,
  setIO,
  isUserOnline,
  getUserSocketId,
  getOnlineUsers,
  emitToUser,
  emitToConversation,
  onlineUsers
};