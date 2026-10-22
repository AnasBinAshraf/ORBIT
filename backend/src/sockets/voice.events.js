import CommunityMember from '../models/CommunityMember.js';
import TeamMember from '../models/TeamMember.js';
import { getIO } from './index.js';
import { communityRoom, userRoom, voiceRoom } from './rooms.js';
import { canAccessChannel, rolesWithAccess } from '../utils/channelAccess.js';
import { getUserTeamIds } from '../utils/teamAccess.js';
import {
  dropChannel,
  findChannelOfUser,
  getChannelInfo,
  getParticipant,
  listCommunityVoice,
  listParticipants,
  removeParticipant,
} from './voice.state.js';

export async function announceParticipants(communityId, channelId) {
  try {
    const info = getChannelInfo(channelId);
    const minRole = info?.minRole ?? 'member';
    const target = getIO().to(communityRoom(communityId));
    let blocked = [];

    if (info?.team) {
      const teamUserIds = await TeamMember.distinct('user', { team: info.team });
      const members = await CommunityMember.find({
        community: communityId,
        role: { $nin: rolesWithAccess('admin') },
        user: { $nin: teamUserIds },
      }).select('user');

      blocked = members.map((member) => userRoom(member.user));
    } else if (minRole !== 'member') {
      const members = await CommunityMember.find({
        community: communityId,
        role: { $nin: rolesWithAccess(minRole) },
      }).select('user');

      blocked = members.map((member) => userRoom(member.user));
    }

    target.except(blocked).emit('voice:participants', {
      communityId,
      channelId,
      participants: listParticipants(channelId),
    });
  } catch (error) {
    console.error('Failed to announce voice participants:', error.message);
  }
}

export async function removeFromVoice(communityId, userId) {
  try {
    const io = getIO();
    const id = String(userId);
    const channelId = findChannelOfUser(id);
    const info = channelId ? getChannelInfo(channelId) : null;

    if (!info || info.communityId !== String(communityId)) return;

    const participant = getParticipant(channelId, id);
    const socket = io.sockets.sockets.get(participant.socketId);

    if (socket) {
      socket.data.voiceChannelId = null;
      socket.leave(voiceRoom(channelId));
      socket.emit('voice:removed', { channelId });
    }

    removeParticipant(channelId, id);
    io.to(voiceRoom(channelId)).emit('voice:peer-left', { channelId, userId: id });
    await announceParticipants(info.communityId, channelId);
  } catch (error) {
    console.error('Failed to remove user from voice:', error.message);
  }
}

export async function syncVoiceAccess(communityId, userId, role) {
  try {
    const id = String(userId);
    const teamIds = await getUserTeamIds(communityId, id);
    const channelId = findChannelOfUser(id);
    const info = channelId ? getChannelInfo(channelId) : null;

    if (
      info &&
      info.communityId === String(communityId) &&
      !canAccessChannel(role, info, teamIds)
    ) {
      await removeFromVoice(communityId, id);
    }

    getIO().to(userRoom(id)).emit('voice:sync', {
      communityId: String(communityId),
      channels: listCommunityVoice(String(communityId), role, teamIds),
    });
  } catch (error) {
    console.error('Failed to sync voice access:', error.message);
  }
}

export function closeVoiceChannel(channelId) {
  const id = String(channelId);
  const communityId = dropChannel(id);

  if (!communityId) return;

  try {
    const io = getIO();
    const room = voiceRoom(id);

    io.to(room).emit('voice:closed', { channelId: id });
    io.in(room).socketsLeave(room);
    io.to(communityRoom(communityId)).emit('voice:participants', {
      communityId,
      channelId: id,
      participants: [],
    });
  } catch (error) {
    console.error('Failed to close voice channel:', error.message);
  }
}