import { env } from '../config/env.js';
import { ApiError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Origin check CSRF mitigation for cookie-authenticated state-changing requests.
 */
export function csrfOriginCheck(req, _res, next) {
  if (SAFE_METHODS.has(req.method) || env.isTest) {
    return next();
  }
  const origin = req.headers.origin;
  if (!origin) {
    // Allow non-browser / same-origin server-to-server requests without Origin header
    return next();
  }
  const isAllowed = env.allowedOrigins.some(
    (allowed) => allowed.replace(/\/$/, '') === origin.replace(/\/$/, '')
  );
  if (!isAllowed) {
    return next(new ApiError(403, 'Blocked by cross-origin request policy.'));
  }
  next();
}
