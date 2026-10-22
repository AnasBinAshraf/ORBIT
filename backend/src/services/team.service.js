import mongoose from 'mongoose';
import Team from '../models/Team.js';
import TeamMember, { TEAM_ROLES } from '../models/TeamMember.js';
import Channel from '../models/Channel.js';
import Message from '../models/Message.js';
import CommunityMember from '../models/CommunityMember.js';
import ApiError from '../utils/ApiError.js';
import { hasPermission } from '../utils/permissions.js';

const PERSON_FIELDS = 'username displayName avatar';

async function inTransaction(work) {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      result = await work(session);
    });
  } finally {
    await session.endSession();
  }

  return result;
}

function toTeamResponse(team, memberCount, myRole) {
  return {
    _id: team._id,
    community: String(team.community),
    name: team.name,
    description: team.description,
    memberCount,
    myRole,
    createdAt: team.createdAt,
  };
}

function toTeamMemberResponse(membership) {
  return {
    userId: membership.user._id,
    username: membership.user.username,
    displayName: membership.user.displayName,
    avatar: membership.user.avatar,
    role: membership.role,
    joinedAt: membership.joinedAt,
  };
}

async function findLeaderCandidate(communityId, userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  const member = await CommunityMember.findOne({ community: communityId, user: userId }).select(
    'user role',
  );

  if (!member) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  if (!hasPermission(member.role, 'team:manage')) {
    throw new ApiError(400, 'A team leader must be an admin or the owner');
  }

  return member;
}

async function findTeamMember(teamId, userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(404, 'That user is not on this team');
  }

  const target = await TeamMember.findOne({ team: teamId, user: userId });

  if (!target) {
    throw new ApiError(404, 'That user is not on this team');
  }

  return target;
}

export async function describeTeam(team, userId) {
  const [memberCount, mine] = await Promise.all([
    TeamMember.countDocuments({ team: team._id }),
    TeamMember.findOne({ team: team._id, user: userId }).select('role'),
  ]);

  return toTeamResponse(team, memberCount, mine?.role ?? null);
}

export async function listTeams(communityId, membership) {
  const mine = await TeamMember.find({ community: communityId, user: membership.user }).select(
    'team role',
  );
  const myRoles = new Map(mine.map((entry) => [String(entry.team), entry.role]));
  const filter = { community: communityId };

  if (!hasPermission(membership.role, 'team:manage')) {
    filter._id = { $in: [...myRoles.keys()] };
  }

  const teams = await Team.find(filter).sort({ name: 1 }).collation({ locale: 'en' });
  const counts = await TeamMember.aggregate([
    { $match: { team: { $in: teams.map((team) => team._id) } } },
    { $group: { _id: '$team', total: { $sum: 1 } } },
  ]);
  const totals = new Map(counts.map((entry) => [String(entry._id), entry.total]));

  return teams.map((team) =>
    toTeamResponse(team, totals.get(String(team._id)) ?? 0, myRoles.get(String(team._id)) ?? null),
  );
}

export async function createTeam(communityId, { name, description, leaderId }, actorId) {
  const leader = await findLeaderCandidate(communityId, leaderId ?? actorId);

  try {
    return await inTransaction(async (session) => {
      const [team] = await Team.create(
        [{ community: communityId, name, description, createdBy: actorId }],
        { session },
      );

      await TeamMember.create(
        [{ team: team._id, community: communityId, user: leader.user, role: 'leader' }],
        { session },
      );

      await Channel.create(
        [
          {
            community: communityId,
            team: team._id,
            name: 'general',
            description: 'General discussion',
            minRole: 'admin',
            createdBy: actorId,
          },
        ],
        { session },
      );

      return team;
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.name && !error.keyPattern?.team) {
      throw new ApiError(409, 'A team with that name already exists');
    }
    throw error;
  }
}

export async function updateTeam(team, changes) {
  try {
    const updated = await Team.findOneAndUpdate({ _id: team._id }, changes, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updated) {
      throw new ApiError(404, 'Team not found');
    }

    return updated;
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'A team with that name already exists');
    }
    throw error;
  }
}

export async function deleteTeam(team) {
  const channelIds = await Channel.find({ team: team._id }).distinct('_id');

  await inTransaction(async (session) => {
    await Message.deleteMany({ channel: { $in: channelIds } }, { session });
    await Channel.deleteMany({ team: team._id }, { session });
    await TeamMember.deleteMany({ team: team._id }, { session });
    await Team.deleteOne({ _id: team._id }, { session });
  });

  return channelIds;
}

export async function listTeamMembers(teamId) {
  const members = await TeamMember.find({ team: teamId })
    .populate('user', PERSON_FIELDS)
    .sort({ joinedAt: 1 });

  return members
    .filter((member) => member.user)
    .map(toTeamMemberResponse)
    .sort((a, b) => TEAM_ROLES.indexOf(a.role) - TEAM_ROLES.indexOf(b.role));
}

export async function addTeamMember(team, userId) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  const inCommunity = await CommunityMember.exists({ community: team.community, user: userId });

  if (!inCommunity) {
    throw new ApiError(404, 'That user is not a member of this community');
  }

  try {
    const created = await TeamMember.create({
      team: team._id,
      community: team.community,
      user: userId,
      role: 'member',
    });

    await created.populate('user', PERSON_FIELDS);

    return toTeamMemberResponse(created);
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'That user is already on this team');
    }
    throw error;
  }
}

export async function changeTeamMemberRole(team, userId, role) {
  const target = await findTeamMember(team._id, userId);

  if (target.role === 'leader') {
    throw new ApiError(400, 'Assign a new leader before changing the leader\'s role');
  }

  const result = await TeamMember.updateOne(
    { _id: target._id, role: { $ne: 'leader' } },
    { role },
  );

  if (result.matchedCount === 0) {
    throw new ApiError(409, 'Team changed. Refresh and try again.');
  }

  const updated = await TeamMember.findById(target._id).populate('user', PERSON_FIELDS);

  return toTeamMemberResponse(updated);
}

export async function removeTeamMember(team, userId) {
  const target = await findTeamMember(team._id, userId);

  if (target.role === 'leader') {
    throw new ApiError(400, 'Assign a new leader before removing the current one');
  }

  const result = await TeamMember.deleteOne({ _id: target._id, role: { $ne: 'leader' } });

  if (result.deletedCount === 0) {
    throw new ApiError(409, 'Team changed. Refresh and try again.');
  }
}

export async function setTeamLeader(team, userId) {
  const candidate = await findLeaderCandidate(team.community, userId);

  await inTransaction(async (session) => {
    const current = await TeamMember.findOne({ team: team._id, role: 'leader' }).session(session);

    if (current && String(current.user) === String(candidate.user)) {
      throw new ApiError(400, 'That user already leads this team');
    }

    if (current) {
      await TeamMember.updateOne({ _id: current._id }, { role: 'moderator' }, { session });
    }

    await TeamMember.updateOne(
      { team: team._id, user: candidate.user },
      { $set: { role: 'leader', community: team.community } },
      { upsert: true, session },
    );
  });
}

export async function removeUserFromTeams(communityId, userId) {
  const memberships = await TeamMember.find({ community: communityId, user: userId }).select(
    'team',
  );

  if (memberships.length === 0) return [];

  await TeamMember.deleteMany({ _id: { $in: memberships.map((entry) => entry._id) } });

  return memberships.map((entry) => String(entry.team));
}

export async function demoteLapsedLeaders(communityId, userId, communityRole) {
  if (hasPermission(communityRole, 'team:manage')) return [];

  const leading = await TeamMember.find({
    community: communityId,
    user: userId,
    role: 'leader',
  }).select('team');

  if (leading.length === 0) return [];

  await TeamMember.updateMany(
    { _id: { $in: leading.map((entry) => entry._id) }, role: 'leader' },
    { role: 'moderator' },
  );

  return leading.map((entry) => String(entry.team));
}

export async function createTeamChannel(team, { name, description, type }, userId) {
  try {
    return await Channel.create({
      community: team.community,
      team: team._id,
      name,
      description,
      type,
      minRole: 'admin',
      createdBy: userId,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'This team already has a channel with that name');
    }
    throw error;
  }
}

export async function deleteTeamChannel(team, channelId) {
  if (!mongoose.isValidObjectId(channelId)) {
    throw new ApiError(404, 'Channel not found');
  }

  const channel = await Channel.findOne({ _id: channelId, team: team._id });

  if (!channel) {
    throw new ApiError(404, 'Channel not found');
  }

  if (channel.type !== 'voice') {
    const textCount = await Channel.countDocuments({ team: team._id, type: { $ne: 'voice' } });

    if (textCount <= 1) {
      throw new ApiError(400, 'A team must keep at least one text channel');
    }
  }

  await inTransaction(async (session) => {
    await Message.deleteMany({ channel: channel._id }, { session });
    await Channel.deleteOne({ _id: channel._id }, { session });
  });

  return channel;
}