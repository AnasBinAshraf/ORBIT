import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import { requireChannel } from '../middleware/requireChannel.js';
import { validate } from '../middleware/validate.js';
import { createChannelSchema } from '../validators/channel.validator.js';
import { list, create, remove, markRead } from '../controllers/channel.controller.js';
import messageRoutes from './message.routes.js';
import { requireTextChannel } from '../middleware/requireTextChannel.js';

const router = Router({ mergeParams: true });

const canManageChannels = requireRole('owner', 'admin');

router.get('/', list);
router.post('/', canManageChannels, validate(createChannelSchema), create);
router.delete('/:channelId', canManageChannels, remove);
router.post('/:channelId/read', requireChannel, markRead);

router.use('/:channelId/messages', requireChannel, requireTextChannel, messageRoutes);

export default router;