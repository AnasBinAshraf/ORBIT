import Channel from '../models/Channel.js';
import Message from '../models/Message.js';
import ApiError from '../utils/ApiError.js';
import { readableFilter } from '../utils/channelAccess.js';

const DEFAULT_LIMIT = 20;
const SNIPPET_LENGTH = 240;

async function readableChannels(communityId, role, teamIds) {
    return Channel.find({ community: communityId, type: 'text', ...readableFilter(role, teamIds) })
    .select('name')
    .lean();
}

function toSnippet(content) {
  return content.length > SNIPPET_LENGTH ? `${content.slice(0, SNIPPET_LENGTH)}…` : content;
}

export async function searchMessages(
  communityId,
  role,
  teamIds,
  { q, channelId, before, limit, userId },
) {
  const pageSize = limit ?? DEFAULT_LIMIT;
  const channels = await readableChannels(communityId, role, teamIds);
  const names = new Map(channels.map((channel) => [String(channel._id), channel.name]));
  let channelIds = channels.map((channel) => channel._id);

  if (channelId) {
    if (!names.has(channelId)) throw new ApiError(404, 'Channel not found');
    channelIds = [channelId];
  }

  const filter = {
    community: communityId,
    channel: { $in: channelIds },
    $text: { $search: q },
    hiddenBy: { $ne: userId },
  };

  if (before) filter._id = { $lt: before };

  const found = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate('author', 'username displayName avatar')
    .lean();

  const results = found.slice(0, pageSize).map((message) => ({
    _id: message._id,
    content: toSnippet(message.content),
    createdAt: message.createdAt,
    channel: { _id: message.channel, name: names.get(String(message.channel)) ?? 'unknown' },
    author: message.author
      ? {
          _id: message.author._id,
          username: message.author.username,
          displayName: message.author.displayName,
          avatar: message.author.avatar,
        }
      : null,
  }));

  return { results, hasMore: found.length > pageSize };
}