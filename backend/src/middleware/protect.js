import { verifyToken, isTokenCurrent } from '../utils/token.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new ApiError(401, 'Authentication required');
    }

    const decoded = verifyToken(token);

    const user = await User.findById(decoded.sub);

    if (!user) {
      throw new ApiError(401, 'User no longer exists');
    }
    
    if (!isTokenCurrent(decoded, user)) {
      throw new ApiError(401, 'Session expired, please log in again');
    }
    req.user = user;

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    if (error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Authentication token has expired'));
    }

    next(error);
  }
}