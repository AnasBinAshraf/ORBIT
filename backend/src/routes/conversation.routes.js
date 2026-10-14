import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { requireConversation } from '../middleware/requireConversation.js';
import { createConversationSchema } from '../validators/conversation.validator.js';
import { start, list, markRead } from '../controllers/conversation.controller.js';
import messageRoutes from './conversationMessage.routes.js';

const router = Router();

router.use(protect);

router.get('/', list);
router.post('/', validate(createConversationSchema), start);

router.post('/:conversationId/read', requireConversation, markRead);
router.use('/:conversationId/messages', requireConversation, messageRoutes);

export default router;