import Channel from '../models/Channel.js';
import CommunityMember from '../models/CommunityMember.js';
import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';
import { canAccessChannel } from '../utils/channelAccess.js';
import { openFilter } from '../utils/conversationStatus.js';
import { getUserTeamIds } from '../utils/teamAccess.js';
import { announceDmCall } from './call.events.js';
import { consumeJoin } from './call.state.js';
import { isId, reply } from './helpers.js';
import { dmCallKey, voiceRoom } from './rooms.js';
import { announceParticipants } from './voice.events.js';
import {
  addParticipant,
  findChannelOfUser,
  getChannelInfo,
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

// Community channels and DM calls announce themselves differently.
function announceChange(channelId, { communityId, members }) {
  if (communityId) return announceParticipants(communityId, channelId);
  if (members) announceDmCall(channelId, members);
}

function leaveVoice(io, socket) {
  const channelId = socket.data.voiceChannelId;

  if (!channelId) return;

  socket.data.voiceChannelId = null;
  socket.leave(voiceRoom(channelId));

  // After a takeover the entry belongs to a newer socket, so leave it alone.
  const entry = getParticipant(channelId, socket.data.userId);

  if (entry?.socketId !== socket.id) return;

  const removed = removeParticipant(channelId, socket.data.userId);

  if (!removed) return;

  io.to(voiceRoom(channelId)).emit('voice:peer-left', {
    channelId,
    userId: socket.data.userId,
  });
  void announceChange(channelId, removed);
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

  const removed = removeParticipant(channelId, userId);

  io.to(voiceRoom(channelId)).emit('voice:peer-left', { channelId, userId });

  if (removed) void announceChange(channelId, removed);
}

// Each resolver answers one question: may this user enter, and where?
async function resolveCommunityTarget(userId, { communityId, channelId }) {
  if (!isId(communityId) || !isId(channelId)) return null;

  const [membership, channel] = await Promise.all([
    CommunityMember.findOne({ community: communityId, user: userId }).select('role'),
    Channel.findOne({ _id: channelId, community: communityId, type: 'voice' }).select(
      'minRole team',
    ),
  ]);

  const teamIds = channel?.team ? await getUserTeamIds(communityId, userId) : undefined;

  if (!membership || !channel || !canAccessChannel(membership.role, channel, teamIds)) {
    return null;
  }

  return {
    key: channelId,
    communityId,
    access: { minRole: channel.minRole, team: channel.team },
    fullMessage: 'This voice channel is full',
  };
}

async function resolveDmTarget(userId, conversationId) {
  if (!isId(conversationId)) return null;

  const key = dmCallKey(conversationId);

  // A fresh call needs the grant from call:accept; a running one can be rejoined.
  const granted = consumeJoin(userId, conversationId);

  if (!granted && !getChannelInfo(key)) return null;

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
    ...openFilter,
  }).select('participants');

  const other = conversation && otherParticipant(conversation, userId);

  if (!other) return null;

  const otherId = String(other);
  const [iBlocked, theyBlocked] = await Promise.all([
    hasBlocked(userId, otherId),
    hasBlocked(otherId, userId),
  ]);

  if (iBlocked || theyBlocked) return null;

  return {
    key,
    communityId: null,
    access: { members: [userId, otherId] },
    fullMessage: 'This call is full',
  };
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
      const body = payload ?? {};

      const [target, user] = await Promise.all([
        body.conversationId
          ? resolveDmTarget(userId, body.conversationId)
          : resolveCommunityTarget(userId, body),
        User.findById(userId).select('username displayName avatar'),
      ]);

      if (!target || !user) {
        return reply(ack, { ok: false, error: 'Channel not found' });
      }

      const { key, communityId, access, fullMessage } = target;

      if (socket.data.voiceChannelId && socket.data.voiceChannelId !== key) {
        leaveVoice(io, socket);
      }

      if (socket.data.voiceChannelId === key) {
        const peers = listParticipants(key).filter((p) => p.userId !== userId);
        return reply(ack, { ok: true, peers });
      }

      // The DB lookups above are async, so the socket may have dropped meanwhile.
      if (!socket.connected) return;

      evictPreviousSession(io, userId);

      if (isFull(key)) return reply(ack, { ok: false, error: fullMessage });

      const peers = listParticipants(key);
      const publicUser = {
        userId,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
      };

      addParticipant(communityId, key, { ...publicUser, socketId: socket.id }, access);
      socket.data.voiceChannelId = key;
      await socket.join(voiceRoom(key));

      socket.to(voiceRoom(key)).emit('voice:peer-joined', {
        channelId: key,
        user: { ...publicUser, video: null },
      });
      await announceChange(key, { communityId, members: access.members ?? null });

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

    const updated = setVideo(channelId, userId, video);

    if (!updated) {
      return reply(ack, { ok: false, error: 'You are not in this voice channel' });
    }

    socket.to(voiceRoom(channelId)).emit('voice:media-state', { channelId, userId, video });
    void announceChange(channelId, updated);
    reply(ack, { ok: true });
  });

  socket.on('disconnect', () => leaveVoice(io, socket));
}