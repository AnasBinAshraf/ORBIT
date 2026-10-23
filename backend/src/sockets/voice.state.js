import { canAccessChannel } from '../utils/channelAccess.js';

export const MAX_VOICE_PARTICIPANTS = 6;

const channels = new Map();

function toPublic({ userId, username, displayName, avatar, video }) {
  return { userId, username, displayName, avatar, video };
}

export function listParticipants(channelId) {
  const entry = channels.get(channelId);
  return entry ? [...entry.participants.values()].map(toPublic) : [];
}

export function listCommunityVoice(communityId, role, teamIds) {
  const result = [];

  for (const [channelId, entry] of channels) {
    if (entry.communityId === communityId && canAccessChannel(role, entry, teamIds)) {
      result.push({ channelId, participants: listParticipants(channelId) });
    }
  }

  return result;
}

export function getChannelInfo(channelId) {
  const entry = channels.get(channelId);

  return entry
    ? { communityId: entry.communityId, minRole: entry.minRole, team: entry.team }
    : null;
}

export function getParticipant(channelId, userId) {
  return channels.get(channelId)?.participants.get(userId) ?? null;
}

export function findChannelOfUser(userId) {
  for (const [channelId, entry] of channels) {
    if (entry.participants.has(userId)) return channelId;
  }

  return null;
}

export function isFull(channelId) {
  return (channels.get(channelId)?.participants.size ?? 0) >= MAX_VOICE_PARTICIPANTS;
}

export function addParticipant(communityId, channelId, participant, access = {}) {
  let entry = channels.get(channelId);

  if (!entry) {
    const { minRole = 'member', team = null } = access;

    entry = {
      communityId,
      minRole,
      team: team ? String(team) : null,
      participants: new Map(),
    };
    channels.set(channelId, entry);
  }

  entry.participants.set(participant.userId, { video: null, ...participant });
}

export function setVideo(channelId, userId, video) {
  const entry = channels.get(channelId);
  const participant = entry?.participants.get(userId);

  if (!participant) return null;

  participant.video = video;
  return entry.communityId;
}

export function removeParticipant(channelId, userId) {
  const entry = channels.get(channelId);

  if (!entry || !entry.participants.delete(userId)) return null;

  if (entry.participants.size === 0) channels.delete(channelId);

  return entry.communityId;
}

export function dropChannel(channelId) {
  const entry = channels.get(channelId);

  if (!entry) return null;

  channels.delete(channelId);
  return entry.communityId;
}