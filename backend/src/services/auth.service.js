import bcrypt from 'bcrypt';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { generateToken } from '../utils/token.js';

const SALT_ROUNDS = 12;

const DUMMY_HASH = await bcrypt.hash('orbit-dummy-password', SALT_ROUNDS);

export async function registerUser({ username, displayName, email, password }) {
  const existing = await User.findOne({ $or: [{ email }, { username }] });

  if (existing) {
    const field = existing.email === email ? 'Email' : 'Username';
    throw new ApiError(409, `${field} is already in use`);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({ username, displayName, email, password: hashedPassword });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'Email or username is already in use');
    }
    throw error;
  }

  return { user, token: generateToken(user.id, user.tokenVersion) };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');

  const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return { user, token: generateToken(user.id, user.tokenVersion) };
}