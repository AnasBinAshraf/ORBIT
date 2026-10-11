import mongoose from 'mongoose';
import Message from '../models/Message.js';
import ApiError from '../utils/ApiError.js';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;
const AUTHOR_FIELDS = 'username displayName avatar';

function toMessageResponse(message) {
  return {
    _id: message._id,
    channel: message.channel,
    content: message.content,
    createdAt: message.createdAt,
    editedAt: message.editedAt,
    author: message.author
      ? {
          _id: message.author._id,
          username: message.author.username,
          displayName: message.author.displayName,
          avatar: message.author.avatar,
        }
      : null,
  };
}

async function findMessage(channelId, messageId) {
  if (!mongoose.isValidObjectId(messageId)) {
    throw new ApiError(404, 'Message not found');
  }

  const message = await Message.findOne({ _id: messageId, channel: channelId });

  if (!message) {
    throw new ApiError(404, 'Message not found');
  }

  return message;
}

export async function getMessages(channelId, { before, limit }) {
  const pageSize = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filter = { channel: channelId };

  if (before !== undefined) {
    if (typeof before !== 'string' || !mongoose.isValidObjectId(before)) {
      throw new ApiError(400, 'Invalid cursor');
    }
    filter._id = { $lt: before };
  }

  const found = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate('author', AUTHOR_FIELDS);

  return {
    messages: found.slice(0, pageSize).map(toMessageResponse),
    hasMore: found.length > pageSize,
  };
}

export async function createMessage(channel, userId, content) {
  const message = await Message.create({
    community: channel.community,
    channel: channel._id,
    author: userId,
    content,
  });

  await message.populate('author', AUTHOR_FIELDS);

  return toMessageResponse(message);
}

export async function editMessage(channelId, messageId, userId, content) {
  const message = await findMessage(channelId, messageId);

  if (String(message.author) !== String(userId)) {
    throw new ApiError(403, 'You can only edit your own messages');
  }

  message.content = content;
  message.editedAt = new Date();
  await message.save();
  await message.populate('author', AUTHOR_FIELDS);

  return toMessageResponse(message);
}

export async function deleteMessage(channelId, messageId, membership) {
  const message = await findMessage(channelId, messageId);

  const isAuthor = String(message.author) === String(membership.user);
  const isStaff = membership.role === 'owner' || membership.role === 'admin';

  if (!isAuthor && !isStaff) {
    throw new ApiError(403, 'You cannot delete this message');
  }

  await message.deleteOne();
}