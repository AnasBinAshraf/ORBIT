import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { list, unreadCount, read, readAll } from '../controllers/notification.controller.js';

const router = Router();

router.use(protect);

router.get('/', list);
router.get('/unread-count', unreadCount);
router.patch('/read-all', readAll);
router.patch('/:notificationId/read', read);

export default router;