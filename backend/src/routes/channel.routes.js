import { Router } from 'express';
import { requirePermission } from '../middleware/requirePermission.js';
import { requireChannel } from '../middleware/requireChannel.js';
import { validate } from '../middleware/validate.js';
import { createChannelSchema } from '../validators/channel.validator.js';
import { list, create, remove, markRead } from '../controllers/channel.controller.js';
import messageRoutes from './message.routes.js';
import pollRoutes from './poll.routes.js';
import scheduleRoutes from './schedule.routes.js';
import { requireTextChannel } from '../middleware/requireTextChannel.js';

const router = Router({ mergeParams: true });

const canManageChannels = requirePermission('channel:manage');

router.get('/', list);
router.post('/', canManageChannels, validate(createChannelSchema), create);
router.delete('/:channelId', canManageChannels, remove);
router.post('/:channelId/read', requireChannel, markRead);

router.use('/:channelId/messages', requireChannel, requireTextChannel, messageRoutes);
router.use('/:channelId/polls', requireChannel, requireTextChannel, pollRoutes);
router.use('/:channelId/schedules', requireChannel, requireTextChannel, scheduleRoutes);
export default router;