import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function generateToken(userId, tokenVersion = 0) {
  return jwt.sign({ sub: userId, tv: tokenVersion }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

export function isTokenCurrent(decoded, user) {
  return (decoded.tv ?? 0) === (user.tokenVersion ?? 0);
}