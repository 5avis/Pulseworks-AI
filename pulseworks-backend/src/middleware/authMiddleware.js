import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function createAuthError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Verify the JWT from the HttpOnly cookie and attach req.user
export async function protect(req, _res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return next(createAuthError(401, 'Not authorized. Please log in.'));
    }

    if (!process.env.JWT_SECRET) {
      return next(createAuthError(500, 'JWT_SECRET is not configured.'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return next(
        createAuthError(401, 'The user for this session no longer exists.')
      );
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(
        createAuthError(401, 'Invalid or expired session. Please log in again.')
      );
    }
    return next(err);
  }
}

// Restrict access to specific user roles (e.g., restrictTo('admin'))
export function restrictTo(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        createAuthError(403, 'You do not have permission to perform this action.')
      );
    }
    return next();
  };
}
