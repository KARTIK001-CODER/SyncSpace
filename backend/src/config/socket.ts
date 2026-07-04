import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { logger } from './logger';
import { env } from './env';

// Maps userId to socketId
const userSocketMap = new Map<string, string>();

export const getSocketIdByUserId = (userId: string) => {
  return userSocketMap.get(userId);
};

export const initSocket = (server: HttpServer) => {
  const allowedOrigins = [env.FRONTEND_URL].filter(Boolean);
  const io = new Server(server, {
    cors: {
      origin: env.NODE_ENV === 'development' ? '*' : allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  });

  // Socket.IO auth middleware — validate JWT token from handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string; email: string };
      socket.data.userId = decoded.userId;
      socket.data.userEmail = decoded.email;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Register User ID
    socket.on('registerUser', async (userId: string) => {
      if (!userId) return;
      socket.data.userId = userId;
      userSocketMap.set(userId, socket.id);
      
      // Update DB presence
      try {
        const user = await User.findByIdAndUpdate(userId, { status: 'online', lastSeen: new Date() }, { new: true });
        if (user) {
          logger.info(`User registered online: ${user.username} (${userId})`);
          // Broadcast presence update
          socket.broadcast.emit('presenceChange', {
            userId: user._id,
            status: 'online',
          });
        }
      } catch (err) {
        logger.error(err, 'Socket registerUser error');
      }
    });

    // Handle Manual Status Change
    socket.on('changeStatus', async ({ userId, status }: { userId: string; status: 'online' | 'away' | 'busy' | 'offline' }) => {
      try {
        const user = await User.findByIdAndUpdate(userId, { status, lastSeen: new Date() }, { new: true });
        if (user) {
          io.emit('presenceChange', {
            userId,
            status,
          });
        }
      } catch (err) {
        logger.error(err, 'Socket changeStatus error');
      }
    });

    // Workspace Rooms Join/Leave
    socket.on('joinWorkspace', (workspaceId: string) => {
      const room = `workspace:${workspaceId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined workspace room: ${room}`);
    });

    socket.on('leaveWorkspace', (workspaceId: string) => {
      const room = `workspace:${workspaceId}`;
      socket.leave(room);
      logger.debug(`Socket ${socket.id} left workspace room: ${room}`);
    });

    // Channel Rooms Join/Leave
    socket.on('joinChannel', (channelId: string) => {
      const room = `channel:${channelId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined channel room: ${room}`);
    });

    socket.on('leaveChannel', (channelId: string) => {
      const room = `channel:${channelId}`;
      socket.leave(room);
      logger.debug(`Socket ${socket.id} left channel room: ${room}`);
    });

    // Code Room Join/Leave
    socket.on('joinCodeRoom', (roomId: string) => {
      const room = `coderoom:${roomId}`;
      socket.join(room);
      logger.debug(`Socket ${socket.id} joined code room: ${room}`);
    });

    socket.on('leaveCodeRoom', (roomId: string) => {
      const room = `coderoom:${roomId}`;
      socket.leave(room);
      logger.debug(`Socket ${socket.id} left code room: ${room}`);
    });

    // Messaging alerts (REST controller triggers it, but sockets can also broadcast typing / reactions)
    socket.on('typing', ({ channelId, userId, username }: { channelId: string; userId: string; username: string }) => {
      socket.to(`channel:${channelId}`).emit('typing', { channelId, userId, username });
    });

    socket.on('stopTyping', ({ channelId, userId }: { channelId: string; userId: string }) => {
      socket.to(`channel:${channelId}`).emit('stopTyping', { channelId, userId });
    });

    // Direct Messages typing
    socket.on('dmTyping', ({ recipientId, userId, username }: { recipientId: string; userId: string; username: string }) => {
      const recipientSocketId = userSocketMap.get(recipientId);
      if (recipientSocketId) {
        socket.to(recipientSocketId).emit('dmTyping', { senderId: userId, username });
      }
    });

    socket.on('dmStopTyping', ({ recipientId, userId }: { recipientId: string; userId: string }) => {
      const recipientSocketId = userSocketMap.get(recipientId);
      if (recipientSocketId) {
        socket.to(recipientSocketId).emit('dmStopTyping', { senderId: userId });
      }
    });

    // Collaborative Code Room synchronization
    socket.on('codeChange', ({ roomId, code, language }: { roomId: string; code: string; language: string }) => {
      // Broadcast to other developers in the room
      socket.to(`coderoom:${roomId}`).emit('codeUpdate', { roomId, code, language });
    });

    // Disconnect Handler
    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.id}`);
      
      const userId = socket.data.userId;
      if (userId) {
        userSocketMap.delete(userId);
        try {
          // Change presence to offline
          const user = await User.findByIdAndUpdate(userId, { status: 'offline', lastSeen: new Date() }, { new: true });
          if (user) {
            io.emit('presenceChange', {
              userId,
              status: 'offline',
            });
            logger.info(`User presence set to offline: ${user.username}`);
          }
        } catch (err) {
          logger.error(err, 'Socket disconnect presence update error');
        }
      }
    });
  });

  return io;
};
