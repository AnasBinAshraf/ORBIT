import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { pollRateLimiter } from '../middleware/rateLimit.js';
import { requirePollManager } from '../middleware/requirePollManager.js';
import { createPollSchema, voteSchema } from '../validators/poll.validator.js';
import { create, vote, close } from '../controllers/poll.controller.js';

const router = Router({ mergeParams: true });

router.post('/', pollRateLimiter, requirePollManager, validate(createPollSchema), create);
router.put('/:messageId/vote', pollRateLimiter, validate(voteSchema), vote);
router.post('/:messageId/close', pollRateLimiter, requirePollManager, close);

export default router;