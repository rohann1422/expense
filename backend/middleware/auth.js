import { User } from '../models/User.js';
import { ApiError } from '../utils/errors.js';
import { ACCESS_COOKIE_NAME, verifyAccessToken } from '../utils/tokens.js';

export async function authenticate(req, _res, next) {
  try {
    let token = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new ApiError(401, 'Session expired or invalid. Please refresh or sign in.'));
    }

    if (payload.type !== 'access' || !payload.sub) {
      return next(new ApiError(401, 'Invalid access token.'));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new ApiError(401, 'User account not found.'));
    }

    if ((user.tokenVersion || 0) !== (payload.tv || 0)) {
      return next(new ApiError(401, 'Session revoked. Please sign in again.'));
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
}
