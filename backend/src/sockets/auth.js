import User from '../models/User.js';
import { verifyToken, isTokenCurrent } from '../utils/token.js';

export async function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token;

  if (typeof token !== 'string' || !token) {
    return next(new Error('Authentication required'));
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub).select('_id tokenVersion');

    if (!user || !isTokenCurrent(decoded, user)) {
      return next(new Error('Authentication required'));
    }

    socket.data.userId = String(user._id);
    next();
  } catch {
    next(new Error('Authentication required'));
  }
}