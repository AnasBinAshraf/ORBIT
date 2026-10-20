import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { conversationStartRateLimiter } from '../middleware/rateLimit.js';
import { requireConversation } from '../middleware/requireConversation.js';
import { requireOpenConversation } from '../middleware/requireOpenConversation.js';
import { createConversationSchema } from '../validators/conversation.validator.js';
import { start, list, markRead, accept, decline } from '../controllers/conversation.controller.js';
import messageRoutes from './conversationMessage.routes.js';

const router = Router();

router.use(protect);

router.get('/', list);
router.post('/', conversationStartRateLimiter, validate(createConversationSchema), start);

router.post('/:conversationId/read', requireConversation, requireOpenConversation, markRead);
router.post('/:conversationId/accept', requireConversation, accept);
router.post('/:conversationId/decline', requireConversation, decline);
router.use(
  '/:conversationId/messages',
  requireConversation,
  requireOpenConversation,
  messageRoutes,
);

export default router;