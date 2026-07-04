import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';

import { env } from './config/env';
import { logger } from './config/logger';
import { connectDB } from './config/db';
import { initSocket } from './config/socket';

// Routes
import authRouter from './routes/auth.routes';
import userRouter from './routes/user.routes';
import workspaceRouter from './routes/workspace.routes';
import channelRouter from './routes/channel.routes';
import messageRouter from './routes/message.routes';
import dmRouter from './routes/dm.routes';
import fileRouter from './routes/file.routes';
import taskRouter from './routes/task.routes';
import coderoomRouter from './routes/coderoom.routes';
import notificationRouter from './routes/notification.routes';
import adminRouter from './routes/admin.routes';
import searchRouter from './routes/search.routes';

// Middleware
import errorHandler from './middlewares/error';

const app = express();
const server = http.createServer(app);

// Initialize Socket
const io = initSocket(server);
app.set('io', io);

// Security & Request Parsing
app.use(helmet({
  crossOriginResourcePolicy: false, // Allows serving static uploads to localhost frontend
}));
const allowedOrigins = [env.FRONTEND_URL].filter(Boolean);
app.use(cors({
  origin: env.NODE_ENV === 'development' ? '*' : allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Serving Uploads Statically
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Routes Mapping
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/workspaces', workspaceRouter);
app.use('/api/channels', channelRouter);
app.use('/api/messages', messageRouter);
app.use('/api/direct-messages', dmRouter);
app.use('/api/files', fileRouter);
app.use('/api/tasks', taskRouter);
app.use('/api/coderooms', coderoomRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/admin', adminRouter);
app.use('/api/search', searchRouter);

// Error Handler
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    server.listen(env.PORT, () => {
      logger.info(`SyncSpace Server is running on port ${env.PORT} [${env.NODE_ENV}]`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful Shutdown
const shutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  io.close(() => logger.info('Socket.IO server closed'));
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
  // Force exit after 10s
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

startServer();
