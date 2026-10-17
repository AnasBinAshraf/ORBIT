import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { receiveFile } from '../middleware/upload.js';
import { uploadRateLimiter, passwordRateLimiter } from '../middleware/rateLimit.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/user.validator.js';
import {
  getProfile,
  updateMe,
  setAvatar,
  clearAvatar,
  changeMyPassword,
} from '../controllers/user.controller.js';

const router = Router();

router.patch('/me', validate(updateProfileSchema), updateMe);
router.put('/me/avatar', uploadRateLimiter, receiveFile, setAvatar);
router.delete('/me/avatar', clearAvatar);
router.put('/me/password', passwordRateLimiter, validate(changePasswordSchema), changeMyPassword);
router.get('/:userId', getProfile);

export default router;