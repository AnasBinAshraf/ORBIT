import mongoose from 'mongoose';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import ApiError from '../utils/ApiError.js';
import { deleteAttachments } from './upload.service.js';
import User from '../models/User.js';
import CommunityMember from '../models/CommunityMember.js';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;
const AUTHOR_FIELDS = 'username displayName avatar';
const MENTION_PATTERN = /(?:^|\s)@([a-z0-9_]{3,20})(?![a-z0-9_])/gi;
const MAX_MENTIONS = 10;

// Turns "@name" tokens into mentions: real users who belong to this community, minus the author.
async function findMentions(communityId, content, authorId) {
  const usernames = [
    ...new Set([...content.matchAll(MENTION_PATTERN)].map((match) => match[1].toLowerCase())),
  ].slice(0, MAX_MENTIONS);

  if (usernames.length === 0) return [];

  const users = await User.find({
    username: { $in: usernames },
    _id: { $ne: authorId },
  }).select('username');

  if (users.length === 0) return [];

  const memberIds = await CommunityMember.distinct('user', {
    community: communityId,
    user: { $in: users.map((user) => user._id) },
  });
  const members = new Set(memberIds.map(String));

  return users
    .filter((user) => members.has(String(user._id)))
    .map((user) => ({ user: user._id, username: user.username }));
}

function toMessageResponse(message) {
  return {
    _id: message._id,
    channel: message.channel ?? null,
    conversation: message.conversation ?? null,
    content: message.content,
    attachments: (message.attachments ?? []).map((file) => ({
      url: file.url,
      fileName: file.fileName,
      mimeType: file.mimeType,
      size: file.size,
      kind: file.kind,
    })),
    reactions: (message.reactions ?? []).map((reaction) => ({
      emoji: reaction.emoji,
      users: reaction.users.map(String),
    })),
        mentions: (message.mentions ?? []).map((mention) => ({
      userId: String(mention.user),
      username: mention.username,
    })),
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

// A scope says where a message lives: { channel: id } or { conversation: id }.
async function findMessage(scope, messageId) {
  if (!mongoose.isValidObjectId(messageId)) {
    throw new ApiError(404, 'Message not found');
  }

  const message = await Message.findOne({ _id: messageId, ...scope });

  if (!message) {
    throw new ApiError(404, 'Message not found');
  }

  return message;
}

async function listMessages(scope, { before, limit }) {
  const pageSize = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filter = { ...scope };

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

async function editInScope(scope, messageId, userId, content) {
  const message = await findMessage(scope, messageId);

  if (String(message.author) !== String(userId)) {
    throw new ApiError(403, 'You can only edit your own messages');
  }

  message.content = content;
    if (message.community) {
    message.mentions = await findMentions(message.community, content, userId);
  }
  message.editedAt = new Date();
  await message.save();
  await message.populate('author', AUTHOR_FIELDS);

  return toMessageResponse(message);
}

async function toggleReactionInScope(scope, messageId, userId, emoji) {
  const message = await findMessage(scope, messageId);
  const reacted = (id) => String(id) === String(userId);
  const entry = message.reactions.find((reaction) => reaction.emoji === emoji);

  if (!entry) {
    message.reactions.push({ emoji, users: [userId] });
  } else if (entry.users.some(reacted)) {
    entry.users = entry.users.filter((id) => !reacted(id));

    if (entry.users.length === 0) {
      message.reactions = message.reactions.filter((reaction) => reaction.emoji !== emoji);
    }
  } else {
    entry.users.push(userId);
  }

  await message.save();
  await message.populate('author', AUTHOR_FIELDS);

  return toMessageResponse(message);
}

// Channels

export function getMessages(channelId, options) {
  return listMessages({ channel: channelId }, options);
}

export async function createMessage(channel, userId, content, attachments = []) {
    const mentions = await findMentions(channel.community, content, userId);

  const message = await Message.create({
    community: channel.community,
    channel: channel._id,
    author: userId,
    content,
    attachments,
    mentions,
  });

  await message.populate('author', AUTHOR_FIELDS);

  return toMessageResponse(message);
}

export function editMessage(channelId, messageId, userId, content) {
  return editInScope({ channel: channelId }, messageId, userId, content);
}

export function toggleReaction(channelId, messageId, userId, emoji) {
  return toggleReactionInScope({ channel: channelId }, messageId, userId, emoji);
}

export async function deleteMessage(channelId, messageId, membership) {
  const message = await findMessage({ channel: channelId }, messageId);

  const isAuthor = String(message.author) === String(membership.user);
  const isStaff = membership.role === 'owner' || membership.role === 'admin';

  if (!isAuthor && !isStaff) {
    throw new ApiError(403, 'You cannot delete this message');
  }

  await message.deleteOne();
  await deleteAttachments(message.attachments);
}

// Direct messages

export function getConversationMessages(conversationId, options) {
  return listMessages({ conversation: conversationId }, options);
}

export async function createConversationMessage(conversation, userId, content, attachments = []) {
  const message = await Message.create({
    conversation: conversation._id,
    author: userId,
    content,
    attachments,
  });

  await Conversation.updateOne({ _id: conversation._id }, { lastMessageAt: message.createdAt });
  await message.populate('author', AUTHOR_FIELDS);

  return toMessageResponse(message);
}

export function editConversationMessage(conversationId, messageId, userId, content) {
  return editInScope({ conversation: conversationId }, messageId, userId, content);
}

export function toggleConversationReaction(conversationId, messageId, userId, emoji) {
  return toggleReactionInScope({ conversation: conversationId }, messageId, userId, emoji);
}

export async function deleteConversationMessage(conversationId, messageId, userId) {
  const message = await findMessage({ conversation: conversationId }, messageId);

  if (String(message.author) !== String(userId)) {
    throw new ApiError(403, 'You can only delete your own messages');
  }

  await message.deleteOne();
  await deleteAttachments(message.attachments);
}