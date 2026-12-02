import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { subscribeSchema, unsubscribeSchema } from '../validators/push.validator.js';
import { publicKey, subscribe, unsubscribe } from '../controllers/push.controller.js';

const router = Router();

router.use(protect);

router.get('/public-key', publicKey);
router.post('/subscribe', validate(subscribeSchema), subscribe);
router.post('/unsubscribe', validate(unsubscribeSchema), unsubscribe);

export default router;