import Channel from '../models/Channel.js';
import CommunityMember from '../models/CommunityMember.js';
import User from '../models/User.js';
import { canAccessChannel } from '../utils/channelAccess.js';
import { getUserTeamIds } from '../utils/teamAccess.js';
import { isId, reply } from './helpers.js';
import { voiceRoom } from './rooms.js';
import { announceParticipants } from './voice.events.js';
import {
  addParticipant,
  findChannelOfUser,
  getParticipant,
  isFull,
  listCommunityVoice,
  listParticipants,
  removeParticipant,
  setVideo,
} from './voice.state.js';

const SIGNAL_TYPES = new Set(['offer', 'answer', 'candidate']);
const VIDEO_SOURCES = new Set(['camera', 'screen']);
const MAX_SIGNAL_BYTES = 64 * 1024;

function isValidSignal(data) {
  if (!data || typeof data !== 'object' || !SIGNAL_TYPES.has(data.type)) return false;

  return Buffer.byteLength(JSON.stringify(data)) <= MAX_SIGNAL_BYTES;
}

function leaveVoice(io, socket) {
  const channelId = socket.data.voiceChannelId;

  if (!channelId) return;

  socket.data.voiceChannelId = null;
  socket.leave(voiceRoom(channelId));

  // After a takeover the entry belongs to a newer socket, so leave it alone.
  const entry = getParticipant(channelId, socket.data.userId);

  if (entry?.socketId !== socket.id) return;

  const communityId = removeParticipant(channelId, socket.data.userId);

  if (!communityId) return;

  io.to(voiceRoom(channelId)).emit('voice:peer-left', {
    channelId,
    userId: socket.data.userId,
  });
  void announceParticipants(communityId, channelId);
}
// A user can only be in one voice channel. If an older session exists
// (another tab, or a ghost left by a dead socket), the new join replaces it.
function evictPreviousSession(io, userId) {
  const channelId = findChannelOfUser(userId);

  if (!channelId) return;

  const previous = getParticipant(channelId, userId);
  const oldSocket = io.sockets.sockets.get(previous.socketId);

  if (oldSocket) {
    oldSocket.data.voiceChannelId = null;
    oldSocket.leave(voiceRoom(channelId));
    oldSocket.emit('voice:removed', { channelId, reason: 'replaced' });
  }

  const communityId = removeParticipant(channelId, userId);

  io.to(voiceRoom(channelId)).emit('voice:peer-left', { channelId, userId });

  if (communityId) void announceParticipants(communityId, channelId);
}
export async function sendVoiceSync(socket, communityId, role) {
  const teamIds = await getUserTeamIds(communityId, socket.data.userId);

  socket.emit('voice:sync', {
    communityId: String(communityId),
    channels: listCommunityVoice(String(communityId), role, teamIds),
  });
}

export function registerVoiceHandlers(io, socket) {
  const { userId } = socket.data;

  socket.on('voice:join', async (payload, ack) => {
    try {
      const { communityId, channelId } = payload ?? {};

      if (!isId(communityId) || !isId(channelId)) {
        return reply(ack, { ok: false, error: 'Channel not found' });
      }

      const [membership, channel, user] = await Promise.all([
        CommunityMember.findOne({ community: communityId, user: userId }).select('role'),
        Channel.findOne({ _id: channelId, community: communityId, type: 'voice' }).select(
          'minRole team',
        ),
        User.findById(userId).select('username displayName avatar'),
      ]);

      const teamIds = channel?.team ? await getUserTeamIds(communityId, userId) : undefined;

      if (!membership || !channel || !user || !canAccessChannel(membership.role, channel, teamIds)) {
        return reply(ack, { ok: false, error: 'Channel not found' });
      }

      if (socket.data.voiceChannelId && socket.data.voiceChannelId !== channelId) {
        leaveVoice(io, socket);
      }

      if (socket.data.voiceChannelId === channelId) {
        const peers = listParticipants(channelId).filter((p) => p.userId !== userId);
        return reply(ack, { ok: true, peers });
      }

      // The DB lookups above are async, so the socket may have dropped meanwhile.
      if (!socket.connected) return;

      evictPreviousSession(io, userId);

      if (isFull(channelId)) {
        return reply(ack, { ok: false, error: 'This voice channel is full' });
      }

      const peers = listParticipants(channelId);

      addParticipant(
        communityId,
        channelId,
        {
          userId,
          socketId: socket.id,
          username: user.username,
          displayName: user.displayName,
          avatar: user.avatar,
        },
        { minRole: channel.minRole, team: channel.team },
      );
      socket.data.voiceChannelId = channelId;
      await socket.join(voiceRoom(channelId));

      socket.to(voiceRoom(channelId)).emit('voice:peer-joined', {
        channelId,
        user: {
          userId,
          username: user.username,
          displayName: user.displayName,
          avatar: user.avatar,
          video: null,
        },
      });
      await announceParticipants(communityId, channelId);

      reply(ack, { ok: true, peers });
    } catch (error) {
      console.error('voice:join failed:', error.message);
      reply(ack, { ok: false, error: 'Something went wrong' });
    }
  });

  socket.on('voice:leave', (payload, ack) => {
    const { channelId } = payload ?? {};

    if (channelId === socket.data.voiceChannelId) leaveVoice(io, socket);

    reply(ack, { ok: true });
  });

  socket.on('voice:signal', (payload, ack) => {
    const { channelId, to, data } = payload ?? {};

    if (!channelId || socket.data.voiceChannelId !== channelId) {
      return reply(ack, { ok: false, error: 'You are not in this voice channel' });
    }

    const target = typeof to === 'string' ? getParticipant(channelId, to) : null;

    if (!target || target.userId === userId) {
      return reply(ack, { ok: false, error: 'That person is not in this voice channel' });
    }

    if (!isValidSignal(data)) {
      return reply(ack, { ok: false, error: 'Invalid signal' });
    }

    io.to(target.socketId).emit('voice:signal', { channelId, from: userId, data });
    reply(ack, { ok: true });
  });

  socket.on('voice:media-state', (payload, ack) => {
    const { channelId, video } = payload ?? {};

    if (!channelId || socket.data.voiceChannelId !== channelId) {
      return reply(ack, { ok: false, error: 'You are not in this voice channel' });
    }

    if (video !== null && !VIDEO_SOURCES.has(video)) {
      return reply(ack, { ok: false, error: 'Invalid media state' });
    }

    const communityId = setVideo(channelId, userId, video);

    if (!communityId) {
      return reply(ack, { ok: false, error: 'You are not in this voice channel' });
    }

    socket.to(voiceRoom(channelId)).emit('voice:media-state', { channelId, userId, video });
    void announceParticipants(communityId, channelId);
    reply(ack, { ok: true });
  });

  socket.on('disconnect', () => leaveVoice(io, socket));
}