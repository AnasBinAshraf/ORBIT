import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import {
  register,
  login,
  getMe,
} from '../controllers/auth.controller.js';
import {
  loginRateLimiter,
  registerRateLimiter,
} from '../middleware/rateLimit.js';
import { protect } from '../middleware/protect.js';

const router = Router();

router.post('/register', registerRateLimiter, validate(registerSchema), register);
router.post('/login', loginRateLimiter, validate(loginSchema), login);
router.get('/me', protect, getMe);

export default router;