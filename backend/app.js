
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import morgan from 'morgan';

import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { csrfOriginCheck } from './middleware/csrf.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
    })
  );

  // Allowed frontend origins
  const allowedOrigins = [
    'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
    ...(env.allowedOrigins || []).map((origin) =>
      origin.replace(/\/$/, '')
    ),
  ];

  // CORS configuration
  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests without an Origin header
        if (!origin) {
          return callback(null, true);
        }

        const normalizedOrigin = origin.replace(/\/$/, '');

        if (
          allowedOrigins.includes(normalizedOrigin) ||
          env.isTest
        ) {
          return callback(null, true);
        }

        console.error('Blocked CORS origin:', normalizedOrigin);

        return callback(new Error('CORS origin not allowed'));
      },

      credentials: true,

      methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS',
      ],

      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
      ],
    })
  );

  // HTTP request logging
  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // Body parsing
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Cookie parser
  app.use(cookieParser());

  // Prevent NoSQL injection
  app.use(mongoSanitize());

  // Prevent HTTP parameter pollution
  app.use(hpp());

  // Static receipt uploads
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; img-src 'self';"
      );
      next();
    },
    express.static(env.uploadsDir)
  );

  // API routes
  app.use('/api', apiLimiter, csrfOriginCheck, apiRoutes);

  // Health/root endpoint
  app.get('/', (_req, res) => {
    res.json({
      name: 'PennyWise API',
      tagline: 'Spend Smarter. Save Better. Live Freely.',
      health: '/api/health',
    });
  });

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
