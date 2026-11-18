import mongoose from 'mongoose';
import CommunityMember from '../models/CommunityMember.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { receiptsEnabled } from '../utils/receipts.js';
import { channelReaderFilter } from '../utils/teamAccess.js';

const LIST_LIMIT = 50;
const USER_FIELDS = 'username displayName avatar';

export function toSeenUser(user) {
  return {
    userId: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar ?? '',
  };
}

// Authors of the messages a reader just moved past, limited to people who can still
// read the channel and have receipts on.
export async function getSeenAudience(channel, readerId, previousId, messageId) {
  const range = previousId ? { $gt: previousId, $lte: messageId } : { $lte: messageId };

  const authorIds = await Message.distinct('author', {
    channel: channel._id,
    author: { $ne: readerId },
    deletedAt: null,
    _id: range,
  });

  if (authorIds.length === 0) return [];

  const readers = await channelReaderFilter(channel);
  const members = await CommunityMember.find({ ...readers, user: { $in: authorIds } }).select(
    'user',
  );
  const enabled = await User.find({
    _id: { $in: members.map((member) => member.user) },
    readReceipts: { $ne: false },
  })
    .select('_id')
    .lean();

  return enabled.map((user) => String(user._id));
}

export async function getSeenList(channel, userId, messageId) {
  if (!mongoose.isValidObjectId(messageId)) {
    throw new ApiError(404, 'Message not found');
  }

  const message = await Message.findOne({
    _id: messageId,
    channel: channel._id,
    author: userId,
    deletedAt: null,
  }).select('_id');

  if (!message) {
    throw new ApiError(404, 'Message not found');
  }

  if (!(await receiptsEnabled(userId))) {
    return { enabled: false, count: 0, users: [] };
  }

  const readers = await channelReaderFilter(channel);
  const members = await CommunityMember.find({
    ...readers,
    user: { $ne: userId },
    [`receipts.${channel._id}`]: { $gte: message._id },
  })
    .select('user')
    .lean();

  const filter = { _id: { $in: members.map((member) => member.user) }, readReceipts: { $ne: false } };

  const [users, count] = await Promise.all([
    User.find(filter).select(USER_FIELDS).sort({ displayName: 1 }).limit(LIST_LIMIT).lean(),
    User.countDocuments(filter),
  ]);

  return { enabled: true, count, users: users.map(toSeenUser) };
}