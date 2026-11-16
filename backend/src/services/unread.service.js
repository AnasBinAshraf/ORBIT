import mongoose from 'mongoose';
import Channel from '../models/Channel.js';
import CommunityMember from '../models/CommunityMember.js';
import Message from '../models/Message.js';
import { getChannels } from './channel.service.js';
import { readableFilter } from '../utils/channelAccess.js';
import { getUserTeamIds, channelReaderFilter } from '../utils/teamAccess.js';

// Counting stops one past the cap, so the UI can show "50+" without counting everything.
export const UNREAD_CAP = 50;
const COUNT_LIMIT = UNREAD_CAP + 1;

// An ObjectId embeds its creation time, so this is the smallest id for a given date.
function idFromDate(date) {
  return mongoose.Types.ObjectId.createFromTime(Math.floor(date.getTime() / 1000));
}

// Messages from other people newer than this member's read marker (or their join date).
export function countChannelUnread(channelId, membership) {
  const marker = membership.lastRead?.get(String(channelId)) ?? idFromDate(membership.joinedAt);

  return Message.countDocuments(
    {
      channel: channelId,
      author: { $ne: membership.user },
      deletedAt: null,
      hiddenBy: { $ne: membership.user },
      _id: { $gt: marker },
    },
    { limit: COUNT_LIMIT },
  );
}

export async function getChannelsWithUnread(communityId, membership) {
  const teamIds = await getUserTeamIds(communityId, membership.user);
  const channels = await getChannels(communityId, membership.role, teamIds);
  const counts = await Promise.all(
    channels.map((channel) => countChannelUnread(channel._id, membership)),
  );

  return channels.map((channel, index) => ({
    ...channel.toJSON(),
    unreadCount: counts[index],
  }));
}

export async function getCommunityUnread(communityId, membership) {
  const teamIds = await getUserTeamIds(communityId, membership.user);
  const channelIds = await Channel.find({
    community: communityId,
    ...readableFilter(membership.role, teamIds),
  }).distinct('_id');
  const counts = await Promise.all(channelIds.map((id) => countChannelUnread(id, membership)));
  const total = counts.reduce((sum, count) => sum + count, 0);

  return Math.min(total, COUNT_LIMIT);
}

// Moves this member's read marker to the newest message in the channel.
export async function markChannelRead(channel, membership) {
  const latest = await Message.findOne({ channel: channel._id }).sort({ _id: -1 }).select('_id');

  if (!latest) return;

  await CommunityMember.updateOne(
    { _id: membership._id },
    { $set: { [`lastRead.${channel._id}`]: latest._id } },
  );
}

// Everyone who can read the channel, except the author.
export async function getChannelRecipients(channel, authorId) {
  const readers = await channelReaderFilter(channel);
  const members = await CommunityMember.find({
    ...readers,
    user: { $ne: authorId },
  }).select('user');

  return members.map((member) => String(member.user));
}