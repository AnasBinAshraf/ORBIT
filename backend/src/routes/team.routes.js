import { Router } from 'express';
import { requirePermission } from '../middleware/requirePermission.js';
import { requireTeam, requireTeamPermission } from '../middleware/requireTeam.js';
import { validate } from '../middleware/validate.js';
import {
  createTeamSchema,
  updateTeamSchema,
  addTeamMemberSchema,
  setLeaderSchema,
  changeTeamRoleSchema,
  createTeamChannelSchema,
} from '../validators/team.validator.js';
import {
  list,
  create,
  show,
  update,
  remove,
  listMembers,
  addMember,
  leave,
  changeRole,
  removeMember,
  setLeader,
  addChannel,
  removeChannel,
} from '../controllers/team.controller.js';

const router = Router({ mergeParams: true });

const canManageTeams = requirePermission('team:manage');
const canEditTeam = requireTeamPermission('team:edit');
const canManageMembers = requireTeamPermission('team:manage-members');
const canManageChannels = requireTeamPermission('team:manage-channels');

router.get('/', list);
router.post('/', canManageTeams, validate(createTeamSchema), create);

router.use('/:teamId', requireTeam);

router.get('/:teamId', show);
router.patch('/:teamId', canEditTeam, validate(updateTeamSchema), update);
router.delete('/:teamId', canManageTeams, remove);

router.get('/:teamId/members', listMembers);
router.post('/:teamId/members', canManageMembers, validate(addTeamMemberSchema), addMember);
router.delete('/:teamId/members/me', leave);
router.patch(
  '/:teamId/members/:userId/role',
  canManageMembers,
  validate(changeTeamRoleSchema),
  changeRole,
);
router.delete('/:teamId/members/:userId', canManageMembers, removeMember);

router.put('/:teamId/leader', canManageTeams, validate(setLeaderSchema), setLeader);

router.post('/:teamId/channels', canManageChannels, validate(createTeamChannelSchema), addChannel);
router.delete('/:teamId/channels/:channelId', canManageChannels, removeChannel);

export default router;