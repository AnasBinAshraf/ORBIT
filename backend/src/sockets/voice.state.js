import { canAccessChannel } from '../utils/channelAccess.js';

export const MAX_VOICE_PARTICIPANTS = 6;
export const MAX_DM_PARTICIPANTS = 2;

// Keyed by channel id for community voice, or by dm:<conversationId> for DM calls.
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
    ? {
        communityId: entry.communityId,
        minRole: entry.minRole,
        team: entry.team,
        members: entry.members,
      }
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
  const entry = channels.get(channelId);
  const limit = entry?.members ? MAX_DM_PARTICIPANTS : MAX_VOICE_PARTICIPANTS;

  return (entry?.participants.size ?? 0) >= limit;
}

export function addParticipant(communityId, channelId, participant, access = {}) {
  let entry = channels.get(channelId);

  if (!entry) {
    const { minRole = 'member', team = null, members = null } = access;

    entry = {
      communityId,
      minRole,
      team: team ? String(team) : null,
      // Only DM calls have this: the two users allowed in.
      members,
      participants: new Map(),
    };
    channels.set(channelId, entry);
  }

  entry.participants.set(participant.userId, { video: null, ...participant });
}

// setVideo and removeParticipant return an object (or null on failure) so DM
// entries, which have no communityId, still read as success.
export function setVideo(channelId, userId, video) {
  const entry = channels.get(channelId);
  const participant = entry?.participants.get(userId);

  if (!participant) return null;

  participant.video = video;
  return { communityId: entry.communityId, members: entry.members };
}

export function removeParticipant(channelId, userId) {
  const entry = channels.get(channelId);

  if (!entry || !entry.participants.delete(userId)) return null;

  // The call lives on while anyone is still in it.
  if (entry.participants.size === 0) channels.delete(channelId);

  return { communityId: entry.communityId, members: entry.members };
}

// Community channels only. DM calls are closed with dropDmCall.
export function dropChannel(channelId) {
  const entry = channels.get(channelId);

  if (!entry || entry.members) return null;

  channels.delete(channelId);
  return entry.communityId;
}

export function dropDmCall(channelId) {
  const entry = channels.get(channelId);

  if (!entry?.members) return null;

  channels.delete(channelId);
  return { members: entry.members, participants: [...entry.participants.values()] };
}

// DM calls this user is allowed in, running or not. Used to restore the
// Rejoin button after a reload.
export function findDmCallKeysOfUser(userId) {
  const keys = [];

  for (const [channelId, entry] of channels) {
    if (entry.members?.some((member) => String(member) === String(userId))) keys.push(channelId);
  }

  return keys;
}