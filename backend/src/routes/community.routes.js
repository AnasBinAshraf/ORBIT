import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { requireMember } from '../middleware/requireMember.js';
import channelRoutes from './channel.routes.js';
import { joinCommunitySchema, createCommunitySchema } from '../validators/community.validator.js';
import { create, list, join, leave, transferOwner, showInviteCode } from '../controllers/community.controller.js';
import { joinRateLimiter } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/requireRole.js';
import { transferOwnershipSchema } from '../validators/community.validator.js';

const router = Router();

router.use(protect);

router.post('/', validate(createCommunitySchema), create);

router.get('/', list);

router.post('/join', joinRateLimiter, validate(joinCommunitySchema), join);

router.delete('/:communityId/members/me', requireMember, leave);

router.use('/:communityId/channels', requireMember, channelRoutes);

router.patch(
  '/:communityId/owner',
  requireMember,
  requireRole('owner'),
  validate(transferOwnershipSchema),
  transferOwner,
);

router.get(
  '/:communityId/invite-code',
  requireMember,
  requireRole('owner', 'admin'),
  showInviteCode,
);

export default router;