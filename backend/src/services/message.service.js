import mongoose from 'mongoose';
import Message, { EDIT_WINDOW_MS } from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import ApiError from '../utils/ApiError.js';
import { deleteAttachments } from './upload.service.js';
import User from '../models/User.js';
import CommunityMember from '../models/CommunityMember.js';
import Channel from '../models/Channel.js';
import { channelReaderFilter } from '../utils/teamAccess.js';
import { hasTeamPermission } from '../utils/teamPermissions.js';
import { hasPermission } from '../utils/permissions.js';
import { canManagePolls } from '../utils/pollAccess.js';
import { deletePollsWhere } from '../utils/pollCleanup.js';
import { deleteSchedulesWhere } from '../utils/scheduleCleanup.js';
import { hasBlocked, otherParticipant } from '../utils/blocks.js';
import { RESERVED_MENTIONS, resolveMentionsAll } from '../utils/mentionAll.js';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;
const AUTHOR_FIELDS = 'username displayName avatar';
const MENTION_PATTERN = /(?:^|\s)@([a-z0-9_]{3,20})(?![a-z0-9_])/gi;
const MAX_MENTIONS = 10;
const SNIPPET_LENGTH = 100;
const POPULATE = [
  { path: 'author', select: AUTHOR_FIELDS },
  {
    path: 'replyTo',
    select: 'author content attachments deletedAt',
    populate: { path: 'author', select: 'username displayName' },
  },
];

// Turns "@name" tokens into mentions: real users who belong to this community, minus the author.
async function findMentions(channel, content, authorId) {
  const usernames = [
    ...new Set([...content.matchAll(MENTION_PATTERN)].map((match) => match[1].toLowerCase())),
   ]
    .filter((name) => !RESERVED_MENTIONS.has(name))
    .slice(0, MAX_MENTIONS);

  if (usernames.length === 0) return [];

  const users = await User.find({
    username: { $in: usernames },
    _id: { $ne: authorId },
  }).select('username');

  if (users.length === 0) return [];

  const readers = await channelReaderFilter(channel);
  const memberIds = await CommunityMember.distinct('user', {
    ...readers,
    user: { $in: users.map((user) => user._id) },
  });
  const members = new Set(memberIds.map(String));

  return users
    .filter((user) => members.has(String(user._id)))
    .map((user) => ({ user: user._id, username: user.username }));
}
function toSnippet(original) {
  if (original.content) return original.content.slice(0, SNIPPET_LENGTH);

  return { image: 'Photo', audio: 'Voice message' }[original.attachments?.[0]?.kind] ?? 'File';
}

function toReply(message) {
  const original = message.replyTo;
  const id = message.populated('replyTo') ?? original;

  if (!id) return null;

  const reply = {
    _id: String(id),
    state: 'unavailable',
    authorId: null,
    authorName: '',
    snippet: '',
  };

  if (!(original instanceof mongoose.Document)) return reply;

  reply.authorId = original.author ? String(original.author._id) : null;
  reply.authorName = original.author
    ? original.author.displayName || original.author.username
    : 'Deleted user';

  if (original.deletedAt) {
    reply.state = 'deleted';
    return reply;
  }

  reply.state = 'available';
  reply.snippet = toSnippet(original);

  return reply;
}
export function toMessageResponse(message) {
  return {
    _id: message._id,
    channel: message.channel ?? null,
    conversation: message.conversation ?? null,
    content: message.content,
    kind: message.kind ?? 'text',
    poll: message.poll ? String(message.poll) : null,
    schedule: message.schedule ? String(message.schedule) : null,
    replyTo: toReply(message),
    attachments: (message.attachments ?? []).map((file) => ({
      url: file.url,
      fileName: file.fileName,
      mimeType: file.mimeType,
      size: file.size,
      kind: file.kind,
      duration: file.duration,
      waveform: file.waveform?.length ? [...file.waveform] : undefined,
    })),
    reactions: (message.reactions ?? []).map((reaction) => ({
      emoji: reaction.emoji,
      users: reaction.users.map(String),
    })),
        mentions: (message.mentions ?? []).map((mention) => ({
      userId: String(mention.user),
      username: mention.username,
    })),
    mentionsAll: Boolean(message.mentionsAll),
    createdAt: message.createdAt,
    editedAt: message.editedAt,
    editableUntil: new Date(new Date(message.createdAt).getTime() + EDIT_WINDOW_MS).toISOString(),
    deleted: Boolean(message.deletedAt),
    deletedByName: message.deletedByName ?? null,    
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

function checkCursor(value) {
  if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
    throw new ApiError(400, 'Invalid cursor');
  }

  return value;
}

// Newer page, used after jumping into the middle of history. Returned newest first,
// like every other page, so the client can treat them all the same way.
async function listAfter(scope, after, pageSize) {
  const found = await Message.find({ ...scope, _id: { $gt: checkCursor(after) } })
    .sort({ _id: 1 })
    .limit(pageSize + 1)
    .populate(POPULATE);

  return {
    messages: found.slice(0, pageSize).reverse().map(toMessageResponse),
    hasMore: true,
    hasNewer: found.length > pageSize,
  };
}

// A window of messages centred on one message (for jumping to a search result).
async function listAround(scope, around, pageSize) {
  const target = await findMessage(scope, around);
  const half = Math.ceil(pageSize / 2);

  const [older, newer] = await Promise.all([
    Message.find({ ...scope, _id: { $lt: target._id } })
      .sort({ _id: -1 })
      .limit(half + 1),
    Message.find({ ...scope, _id: { $gt: target._id } })
      .sort({ _id: 1 })
      .limit(half + 1),
  ]);

  const window = [...newer.slice(0, half).reverse(), target, ...older.slice(0, half)];
  await Message.populate(window, POPULATE);

  return {
    messages: window.map(toMessageResponse),
    hasMore: older.length > half,
    hasNewer: newer.length > half,
  };
}

async function listMessages(scope, { before, after, around, limit }) {
  const pageSize = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);

  if (around !== undefined) return listAround(scope, around, pageSize);
  if (after !== undefined) return listAfter(scope, after, pageSize);

  const filter = { ...scope };

  if (before !== undefined) filter._id = { $lt: checkCursor(before) };

  const found = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate(POPULATE);

  return {
    messages: found.slice(0, pageSize).map(toMessageResponse),
    hasMore: found.length > pageSize,
    hasNewer: false,
  };
}
function assertNotDeleted(message) {
  if (message.deletedAt) {
    throw new ApiError(400, 'This message was deleted');
  }
}

async function buildTombstone(message, deletedByName = null) {
  const files = message.attachments.map(({ publicId, kind }) => ({ publicId, kind }));

  message.content = '';
  message.attachments = [];
  message.reactions = [];
  message.mentions = [];
  message.replyTo = null;
  message.deletedAt = new Date();
  message.deletedByName = deletedByName;

  await message.save();
  await deleteAttachments(files);
  await message.populate(POPULATE);

  return toMessageResponse(message);
}

async function editInScope(scope, messageId, userId, content) {
  const message = await findMessage(scope, messageId);

  if (String(message.author) !== String(userId)) {
    throw new ApiError(403, 'You can only edit your own messages');
  }

  
  if (message.kind === 'poll' || message.kind === 'schedule') {
      throw new ApiError(400, 'This message cannot be edited');
  }
  assertNotDeleted(message);
  if (Date.now() - message.createdAt.getTime() > EDIT_WINDOW_MS) {
    throw new ApiError(
      403,
      `Messages can only be edited within ${EDIT_WINDOW_MS / 60000} minutes of sending`,
    );
  }
  message.content = content;
        if (message.community) {
    const channel = await Channel.findById(message.channel).select('community minRole team');

    if (channel) message.mentions = await findMentions(channel, content, userId);
  }
  message.editedAt = new Date();
  await message.save();
  await message.populate(POPULATE);

  return toMessageResponse(message);
}

async function toggleReactionInScope(scope, messageId, userId, emoji) {
  const message = await findMessage(scope, messageId);
  assertNotDeleted(message);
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
  await message.populate(POPULATE);

  return toMessageResponse(message);
}
async function resolveReplyTarget(scope, replyToId) {
  if (!replyToId) return null;

  const target = await Message.findOne({ _id: replyToId, ...scope }).select('kind deletedAt');

  if (!target) {
    throw new ApiError(404, 'The message you are replying to was not found');
  }

  if (target.deletedAt) {
    throw new ApiError(400, 'You cannot reply to a deleted message');
  }

  if ((target.kind ?? 'text') !== 'text') {
    throw new ApiError(400, 'You cannot reply to this kind of message');
  }

  return target._id;
}
// Channels

export function getMessages(channelId, userId, options) {
  return listMessages({ channel: channelId, hiddenBy: { $ne: userId } }, options);
}

export async function createMessage(channel, userId, content, attachments = [], replyTo = null) {
  const mentions = await findMentions(channel, content, userId);
  const mentionsAll = await resolveMentionsAll(channel, content, userId);
  const replyTarget = await resolveReplyTarget(
    { channel: channel._id, hiddenBy: { $ne: userId } },
    replyTo,
  );
  const message = await Message.create({
    community: channel.community,
    channel: channel._id,
    author: userId,
    content,
    attachments,
    mentions,
    mentionsAll,
    replyTo: replyTarget,
  });

  await message.populate(POPULATE);

  return toMessageResponse(message);
}

export function editMessage(channelId, messageId, userId, content) {
  return editInScope({ channel: channelId }, messageId, userId, content);
}

export function toggleReaction(channelId, messageId, userId, emoji) {
  return toggleReactionInScope({ channel: channelId }, messageId, userId, emoji);
}

async function canDeleteOthersMessage(message, role, teamRole) {
  if (hasPermission(role, 'message:delete-any')) return true;

  const mayDeleteMembers =
    hasPermission(role, 'message:delete-member') || hasTeamPermission(teamRole, 'team:moderate');

  if (!mayDeleteMembers) return false;

  const author = await CommunityMember.findOne({
    community: message.community,
    user: message.author,
  }).select('role');

  return !author || author.role === 'member';
}

async function removeChannelMessage(message, membership, teamRole) {
  const isAuthor = String(message.author) === String(membership.user);
  const isCard = message.kind === 'poll' || message.kind === 'schedule';
  const mayDelete =
    isAuthor ||
    (isCard && canManagePolls(membership.role, teamRole)) ||
    (await canDeleteOthersMessage(message, membership.role, teamRole));

  if (!mayDelete) {
    throw new ApiError(403, 'You cannot delete this message');
  }

  if (isCard) {
    if (message.kind === 'poll') await deletePollsWhere({ _id: message.poll });
    else await deleteSchedulesWhere({ _id: message.schedule });

    await message.deleteOne();
    return null;
  }

  if (isAuthor) return buildTombstone(message);

  const actor = await User.findById(membership.user).select('username displayName');

  return buildTombstone(message, actor?.displayName || actor?.username || null);
}

export async function deleteMessage(channelId, messageId, membership, teamRole = null) {
  const message = await findMessage({ channel: channelId }, messageId);
  assertNotDeleted(message);

  return removeChannelMessage(message, membership, teamRole);
}

export async function bulkDeleteMessages(channelId, messageIds, membership, teamRole = null) {
  const messages = await Message.find({
    _id: { $in: messageIds },
    channel: channelId,
    deletedAt: null,
  }).sort({ _id: 1 });

  const tombstones = [];
  const removed = [];

  for (const message of messages) {
    try {
      const tombstone = await removeChannelMessage(message, membership, teamRole);

      if (tombstone) tombstones.push(tombstone);
      else removed.push(String(message._id));
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }

  return { tombstones, removed, skipped: messageIds.length - tombstones.length - removed.length };
}
// Direct messages

export function getConversationMessages(conversationId, userId, options) {
  return listMessages(
    { conversation: conversationId, hiddenFrom: { $ne: userId }, hiddenBy: { $ne: userId } },
    options,
  );
}

export async function getConversationMessage(conversationId, messageId) {
  const message = await findMessage({ conversation: conversationId }, messageId);
  await message.populate(POPULATE);

  return toMessageResponse(message);
}

export async function createConversationMessage(conversation, userId, content, attachments = [], replyTo = null) {
  const recipientId = otherParticipant(conversation, userId);
  const hidden = recipientId ? await hasBlocked(recipientId, userId) : false;
  const replyTarget = await resolveReplyTarget(
    { conversation: conversation._id, hiddenFrom: { $ne: userId }, hiddenBy: { $ne: userId } },
    replyTo,
  );
  const message = await Message.create({
    conversation: conversation._id,
    author: userId,
    content,
    attachments,
    hiddenFrom: hidden ? recipientId : undefined,
    replyTo: replyTarget,
  });

  if (!hidden) {
    await Conversation.updateOne({ _id: conversation._id }, { lastMessageAt: message.createdAt });
  }

  await message.populate(POPULATE);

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
  assertNotDeleted(message);

  if (String(message.author) !== String(userId)) {
    throw new ApiError(403, 'You can only delete your own messages');
  }

  return buildTombstone(message);
}

export async function bulkDeleteConversationMessages(conversationId, messageIds, userId) {
  const messages = await Message.find({
    _id: { $in: messageIds },
    conversation: conversationId,
    author: userId,
    deletedAt: null,
  }).sort({ _id: 1 });

  const tombstones = [];

  for (const message of messages) {
    tombstones.push(await buildTombstone(message));
  }

  return { tombstones, removed: [], skipped: messageIds.length - tombstones.length };
}


async function addToHidden(scope, messageIds, userId) {
  const result = await Message.updateMany(
    { _id: { $in: messageIds }, ...scope },
    { $addToSet: { hiddenBy: userId } },
  );

  return result.matchedCount;
}

async function purgeFullyHidden(conversation, messageIds) {
  const participantIds = conversation.participants.map(
    (participant) => participant._id ?? participant,
  );

  const messages = await Message.find({
    _id: { $in: messageIds },
    conversation: conversation._id,
    hiddenBy: { $all: participantIds },
  }).select('attachments');

  if (messages.length === 0) return;

  const files = messages.flatMap((message) =>
    message.attachments.map(({ publicId, kind }) => ({ publicId, kind })),
  );

  await Message.deleteMany({ _id: { $in: messages.map((message) => message._id) } });
  await deleteAttachments(files);
}

export function hideChannelMessages(channelId, messageIds, userId) {
  return addToHidden({ channel: channelId }, messageIds, userId);
}

export async function hideConversationMessages(conversation, messageIds, userId) {
  const hidden = await addToHidden(
    { conversation: conversation._id, hiddenFrom: { $ne: userId } },
    messageIds,
    userId,
  );

  await purgeFullyHidden(conversation, messageIds);

  return hidden;
}