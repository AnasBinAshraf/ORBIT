import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { requireMember } from '../middleware/requireMember.js';
import { requireRole } from '../middleware/requireRole.js';
import { requirePermission } from '../middleware/requirePermission.js';
import { joinRateLimiter } from '../middleware/rateLimit.js';
import channelRoutes from './channel.routes.js';
import activityRoutes from './activity.routes.js';
import {
  createCommunitySchema,
  joinCommunitySchema,
  transferOwnershipSchema,
  changeRoleSchema,
  banMemberSchema,
} from '../validators/community.validator.js';
import {
  create,
  list,
  join,
  leave,
  transferOwner,
  showInviteCode,
  remove,
  listMembers,
  changeRole,
} from '../controllers/community.controller.js';
import { kick, ban, showBans, unban } from '../controllers/moderation.controller.js';

const router = Router();

router.use(protect);

router.post('/', validate(createCommunitySchema), create);

router.get('/', list);

router.post('/join', joinRateLimiter, validate(joinCommunitySchema), join);

router.delete('/:communityId/members/me', requireMember, leave);

router.use('/:communityId/channels', requireMember, channelRoutes);

router.use('/:communityId/activity', requireMember, activityRoutes);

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
  requirePermission('invite:view'),
  showInviteCode,
);

router.get('/:communityId/members', requireMember, listMembers);

router.patch(
  '/:communityId/members/:userId/role',
  requireMember,
  requireRole('owner'),
  validate(changeRoleSchema),
  changeRole,
);

router.delete(
  '/:communityId/members/:userId',
  requireMember,
  requirePermission('member:kick'),
  kick,
);

router.post(
  '/:communityId/bans',
  requireMember,
  requirePermission('member:ban'),
  validate(banMemberSchema),
  ban,
);

router.get('/:communityId/bans', requireMember, requirePermission('member:ban'), showBans);

router.delete(
  '/:communityId/bans/:userId',
  requireMember,
  requirePermission('member:ban'),
  unban,
);

router.delete('/:communityId', requireMember, requireRole('owner'), remove);

export default router;