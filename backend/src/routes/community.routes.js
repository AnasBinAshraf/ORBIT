import { Router } from 'express';
import { protect } from '../middleware/protect.js';
import { validate } from '../middleware/validate.js';
import { requireMember } from '../middleware/requireMember.js';
import { requireRole } from '../middleware/requireRole.js';
import { requirePermission } from '../middleware/requirePermission.js';
import { joinRateLimiter, searchRateLimiter, uploadRateLimiter } from '../middleware/rateLimit.js';
import { receiveFile } from '../middleware/upload.js';
import channelRoutes from './channel.routes.js';
import activityRoutes from './activity.routes.js';
import projectRoutes from './project.routes.js';
import teamRoutes from './team.routes.js';
import { useCommunityScope } from '../middleware/requireProjectScope.js';
import {
  createCommunitySchema,
  joinCommunitySchema,
  transferOwnershipSchema,
  changeRoleSchema,
  banMemberSchema,
  updateSettingsSchema,
  updateCommunitySchema,
} from '../validators/community.validator.js';
import {
  create,
  list,
  join,
  joinPublic,
  leave,
  transferOwner,
  showInviteCode,
  remove,
  listMembers,
  changeRole,
} from '../controllers/community.controller.js';
import { kick, ban, showBans, unban } from '../controllers/moderation.controller.js';
import {
  preview,
  listRequests,
  approve,
  reject,
  setJoinMode,
} from '../controllers/joinRequest.controller.js';
import {
  showProfile,
  updateDetails,
  setIcon,
  clearIcon,
} from '../controllers/communityProfile.controller.js';
import { findCommunities } from '../controllers/communitySearch.controller.js';
const router = Router();

router.use(protect);

router.post('/', validate(createCommunitySchema), create);

router.get('/', list);
router.get('/search', searchRateLimiter, findCommunities);
router.post('/join', joinRateLimiter, validate(joinCommunitySchema), join);
router.post('/:communityId/join-public', joinRateLimiter, joinPublic);
router.post('/preview', joinRateLimiter, validate(joinCommunitySchema), preview);

router.delete('/:communityId/members/me', requireMember, leave);

router.use('/:communityId/channels', requireMember, channelRoutes);

router.use('/:communityId/activity', requireMember, activityRoutes);

router.use('/:communityId/projects', requireMember, useCommunityScope, projectRoutes);

router.use('/:communityId/teams', requireMember, teamRoutes);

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

router.get(
  '/:communityId/join-requests',
  requireMember,
  requirePermission('request:manage'),
  listRequests,
);

router.post(
  '/:communityId/join-requests/:userId/approve',
  requireMember,
  requirePermission('request:manage'),
  approve,
);

router.post(
  '/:communityId/join-requests/:userId/reject',
  requireMember,
  requirePermission('request:manage'),
  reject,
);

router.patch(
  '/:communityId/settings',
  requireMember,
  requireRole('owner'),
  validate(updateSettingsSchema),
  setJoinMode,
);

router.get('/:communityId/profile', requireMember, showProfile);

router.patch(
  '/:communityId',
  requireMember,
  requirePermission('community:edit'),
  validate(updateCommunitySchema),
  updateDetails,
);

router.put(
  '/:communityId/icon',
  requireMember,
  requirePermission('community:edit'),
  uploadRateLimiter,
  receiveFile,
  setIcon,
);

router.delete(
  '/:communityId/icon',
  requireMember,
  requirePermission('community:edit'),
  clearIcon,
);

router.delete('/:communityId', requireMember, requireRole('owner'), remove);

export default router;