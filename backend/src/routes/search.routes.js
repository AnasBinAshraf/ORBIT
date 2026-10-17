import { Router } from 'express';
import { searchRateLimiter } from '../middleware/rateLimit.js';
import { search } from '../controllers/search.controller.js';

const router = Router({ mergeParams: true });

router.get('/', searchRateLimiter, search);

export default router;