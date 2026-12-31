
import { env } from '../config/env.js';
import { ApiError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfOriginCheck(req, _res, next) {
  if (SAFE_METHODS.has(req.method) || env.isTest) {
    return next();
  }

  const origin = req.headers.origin;

  if (!origin) {
    return next();
  }

  // Allow configured origins
  const isConfiguredOrigin = env.allowedOrigins.some(
    (allowed) =>
      allowed.replace(/\/$/, '') === origin.replace(/\/$/, '')
  );

  // Allow preview deployments belonging to your Vercel project
  const isVercelPreviewOrigin =
    /^https:\/\/expense-[a-z0-9-]+-rohann1422s-projects\.vercel\.app$/i
      .test(origin);

  if (!isConfiguredOrigin && !isVercelPreviewOrigin) {
    console.error('Blocked by CSRF origin check:', origin);
    return next(
      new ApiError(403, 'Blocked by cross-origin request policy.')
    );
  }

  next();
}
