import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { requireMember } from '../middleware/requireMember.js';
import channelRoutes from './channel.routes.js';
import { createCommunitySchema } from '../validators/community.validator.js';
import { create, list } from '../controllers/community.controller.js';

const router = Router();

router.use(protect);

router.post('/', validate(createCommunitySchema), create);

router.get('/', list);

router.use('/:communityId/channels', requireMember, channelRoutes);

export default router;