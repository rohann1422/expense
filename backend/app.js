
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

  // =====================================================
  // 1. SECURITY HEADERS
  // =====================================================

  app.use(
    helmet({
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
    })
  );

  // =====================================================
  // 2. ALLOWED FRONTEND ORIGINS
  // =====================================================

  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'https://expense-lemon-six.vercel.app',
    ...(env.allowedOrigins || []).map((origin) =>
      origin.replace(/\/$/, '')
    ),
  ];

  // Remove duplicate origins
  const uniqueAllowedOrigins = [...new Set(allowedOrigins)];

  // =====================================================
  // 3. CORS CONFIGURATION
  // =====================================================

  const corsOptions = {
    origin(origin, callback) {
      // Allow requests without an Origin header
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, '');

      if (
        uniqueAllowedOrigins.includes(normalizedOrigin) ||
        env.isTest
      ) {
        console.log('Allowed CORS origin:', normalizedOrigin);
        return callback(null, true);
      }

      console.error('Blocked CORS origin:', normalizedOrigin);

      // Reject without generating an Express 500 error
      return callback(null, false);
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

    optionsSuccessStatus: 204,
  };

  // Apply CORS before API routes and CSRF middleware.
  // cors handles OPTIONS preflight requests automatically.
  app.use(cors(corsOptions));

  // =====================================================
  // 4. HTTP REQUEST LOGGING
  // =====================================================

  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // =====================================================
  // 5. BODY PARSING
  // =====================================================

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // =====================================================
  // 6. COOKIE PARSER
  // =====================================================

  app.use(cookieParser());

  // =====================================================
  // 7. NOSQL INJECTION PROTECTION
  // =====================================================

  app.use(mongoSanitize());

  // =====================================================
  // 8. HTTP PARAMETER POLLUTION PROTECTION
  // =====================================================

  app.use(hpp());

  // =====================================================
  // 9. STATIC RECEIPT UPLOADS
  // =====================================================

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

  // =====================================================
  // 10. API ROUTES
  // =====================================================

  app.use(
    '/api',
    apiLimiter,
    csrfOriginCheck,
    apiRoutes
  );

  // =====================================================
  // 11. ROOT / HEALTH ENDPOINT
  // =====================================================

  app.get('/', (_req, res) => {
    res.json({
      name: 'PennyWise API',
      tagline: 'Spend Smarter. Save Better. Live Freely.',
      health: '/api/health',
    });
  });

  // =====================================================
  // 12. NOT FOUND HANDLER
  // =====================================================

  app.use(notFoundHandler);

  // =====================================================
  // 13. GLOBAL ERROR HANDLER
  // =====================================================

  app.use(errorHandler);

  return app;
}
