import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isProd = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

const generatedDevAccess = crypto.randomBytes(48).toString('hex');
const generatedDevRefresh = crypto.randomBytes(48).toString('hex');

const rawClientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isTest,
  port: Number(process.env.PORT) || 5003,
  clientUrl: rawClientUrls[0] || 'http://localhost:5173',
  allowedOrigins: rawClientUrls,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret:
    process.env.JWT_SECRET || (isProd ? '' : generatedDevAccess),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || (isProd ? '' : generatedDevRefresh),
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isProd,
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'lax'),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    enabled: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    ),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'PennyWise <no-reply@pennywise.app>',
    enabled: Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ),
  },
  ai: {
    provider: (process.env.AI_PROVIDER || '').toLowerCase(),
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || '',
    enabled: Boolean(process.env.AI_API_KEY),
  },
  enableRecurringCron: process.env.ENABLE_RECURRING_CRON !== 'false',
  uploadsDir: path.resolve(__dirname, '../uploads'),
};

export function validateEnv() {
  const missing = [];
  if (!env.isTest) {
    if (!env.mongodbUri) missing.push('MONGODB_URI');
    if (isProd) {
      if (!env.jwtSecret || env.jwtSecret.length < 32) {
        missing.push('JWT_SECRET (min 32 chars)');
      }
      if (!env.jwtRefreshSecret || env.jwtRefreshSecret.length < 32) {
        missing.push('JWT_REFRESH_SECRET (min 32 chars)');
      }
    }
  }

  if (env.mongodbUri && env.mongodbUri.includes('<ROTATED_DB_PASSWORD>')) {
    throw new Error(
      'MONGODB_URI still contains the <ROTATED_DB_PASSWORD> placeholder. Please update backend/.env with your actual MongoDB Atlas password.'
    );
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Copy backend/.env.example to backend/.env and configure them.`
    );
  }
}
