import mongoose from 'mongoose';
import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';
import ApiError from '../utils/ApiError.js';
import { hasPermission } from '../utils/permissions.js';
import { canActInTeam } from '../utils/teamPermissions.js';

export async function requireTeam(req, res, next) {
  const { communityId, teamId } = req.params;

  if (!mongoose.isValidObjectId(teamId)) {
    throw new ApiError(404, 'Team not found');
  }

  const team = await Team.findOne({ _id: teamId, community: communityId });
  const teamMember = team
    ? await TeamMember.findOne({ team: team._id, user: req.user.id })
    : null;
  const isStaff = hasPermission(req.membership.role, 'team:manage');

  if (!team || (!teamMember && !isStaff)) {
    throw new ApiError(404, 'Team not found');
  }

  req.team = team;
  req.teamMember = teamMember;
  next();
}

export function requireTeamPermission(permission) {
  return (req, res, next) => {
    if (!canActInTeam(req.membership.role, req.teamMember?.role, permission)) {
      throw new ApiError(403, 'You do not have permission to do that');
    }

    next();
  };
}