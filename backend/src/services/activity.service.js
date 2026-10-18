import mongoose from 'mongoose';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { hiddenMinRoles } from '../utils/channelAccess.js';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;

function toActivityResponse(entry) {
  return {
    _id: entry._id,
    community: entry.community,
    type: entry.type,
    actor: entry.actor,
    target: entry.target ?? null,
    meta: entry.meta ? Object.fromEntries(entry.meta) : {},
    createdAt: entry.createdAt,
  };
}

async function toPerson(userId) {
  const user = await User.findById(userId).select('username displayName');

  if (!user) return null;

  return {
    userId: user._id,
    username: user.username,
    displayName: user.displayName,
  };
}

export async function recordActivity(communityId, type, actorId, { targetId, meta } = {}) {
  const [actor, target] = await Promise.all([
    toPerson(actorId),
    targetId ? toPerson(targetId) : null,
  ]);

  if (!actor) return null;

  const entry = await ActivityLog.create({
    community: communityId,
    type,
    actor,
    ...(target && { target }),
    ...(meta && { meta }),
  });

  return toActivityResponse(entry);
}

export async function getActivity(communityId, role, { before, limit }) {
  const pageSize = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filter = {
    community: communityId,
    'meta.minRole': { $nin: hiddenMinRoles(role) },
  };

  if (before !== undefined) {
    if (typeof before !== 'string' || !mongoose.isValidObjectId(before)) {
      throw new ApiError(400, 'Invalid cursor');
    }
    filter._id = { $lt: before };
  }

  const found = await ActivityLog.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1);

  return {
    entries: found.slice(0, pageSize).map(toActivityResponse),
    hasMore: found.length > pageSize,
  };
}