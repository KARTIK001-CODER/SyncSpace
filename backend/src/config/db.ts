import mongoose from 'mongoose';
import { env } from './env';
import { logger } from './logger';

export const connectDB = async (): Promise<void> => {
  try {
    logger.info(`Attempting to connect to MongoDB at ${env.MONGODB_URI}...`);
    // Short timeout so we fallback quickly if MongoDB is not running
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    logger.info('Successfully connected to MongoDB.');
  } catch (error) {
    logger.warn('Local MongoDB connection failed. Booting in-memory MongoDB fallback...');
    try {
      // Dynamic import to avoid loading it if MongoDB is running
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      
      logger.info(`In-memory MongoDB server created. Connecting to: ${mongoUri}`);
      await mongoose.connect(mongoUri);
      logger.info('Successfully connected to in-memory MongoDB.');
      
      // Handle cleanup on shutdown
      process.on('SIGTERM', async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
      });
    } catch (fallbackError) {
      logger.error('Failed to initialize in-memory MongoDB fallback:', fallbackError);
      process.exit(1);
    }
  }
};
export default connectDB;
