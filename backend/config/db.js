import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

let isConnected = false;

export async function connectDB(uri) {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!uri) {
    throw new Error(
      'MongoDB connection URI is missing. Please set MONGODB_URI in backend/.env.'
    );
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    isConnected = true;
    logger.info('MongoDB connected successfully', {
      dbName: mongoose.connection.name,
      host: mongoose.connection.host,
    });
  });

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error', { message: err.message });
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('MongoDB disconnected');
  });

  try {
    await mongoose.connect(uri, {
      dbName: 'expense_tracker',
      serverSelectionTimeoutMS: 10000,
      autoIndex: process.env.NODE_ENV !== 'production',
    });
    isConnected = true;
    return mongoose.connection;
  } catch (err) {
    logger.error('Failed to connect to MongoDB Atlas', {
      message: err.message,
      hint: 'Verify MONGODB_URI credentials, Atlas Network Access IP whitelist, and database user permissions.',
    });
    throw err;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
}

export function getDbStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    readyState: mongoose.connection.readyState,
    name: mongoose.connection.name || null,
  };
}
