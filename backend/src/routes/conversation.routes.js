import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { createConversationSchema } from '../validators/conversation.validator.js';
import { start, list } from '../controllers/conversation.controller.js';

const router = Router();

router.use(protect);

router.get('/', list);
router.post('/', validate(createConversationSchema), start);

export default router;