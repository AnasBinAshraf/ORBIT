import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { createChannelSchema } from '../validators/channel.validator.js';
import { list, create, remove } from '../controllers/channel.controller.js';

const router = Router({ mergeParams: true });

const canManageChannels = requireRole('owner', 'admin');

router.get('/', list);
router.post('/', canManageChannels, validate(createChannelSchema), create);
router.delete('/:channelId', canManageChannels, remove);

export default router;