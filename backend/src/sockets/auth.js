import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';

export async function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token;

  if (typeof token !== 'string' || !token) {
    return next(new Error('Authentication required'));
  }

  try {
    const { sub } = verifyToken(token);
    const user = await User.findById(sub).select('_id');

    if (!user) {
      return next(new Error('Authentication required'));
    }

    socket.data.userId = String(user._id);
    next();
  } catch {
    next(new Error('Authentication required'));
  }
}