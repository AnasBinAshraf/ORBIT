import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { pollRateLimiter } from '../middleware/rateLimit.js';
import { requirePollManager } from '../middleware/requirePollManager.js';
import {
  createScheduleSchema,
  availabilitySchema,
  fixSchema,
} from '../validators/schedule.validator.js';
import { create, availability, fix } from '../controllers/schedule.controller.js';

const router = Router({ mergeParams: true });

router.post('/', pollRateLimiter, requirePollManager, validate(createScheduleSchema), create);
router.put('/:messageId/availability', pollRateLimiter, validate(availabilitySchema), availability);
router.post('/:messageId/fix', pollRateLimiter, requirePollManager, validate(fixSchema), fix);

export default router;