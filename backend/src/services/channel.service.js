import mongoose from 'mongoose';
import Channel from '../models/Channel.js';
import ApiError from '../utils/ApiError.js';
import Message from '../models/Message.js';
import { canAccessChannel, readableFilter } from '../utils/channelAccess.js';
import { deletePollsWhere } from '../utils/pollCleanup.js';
import { deleteSchedulesWhere } from '../utils/scheduleCleanup.js';
export async function getChannels(communityId, role, teamIds) {
  const filter = role
    ? { community: communityId, ...readableFilter(role, teamIds) }
    : { community: communityId };

  return Channel.find(filter).sort({ createdAt: 1 });
}

export async function createChannel(
  communityId,
  { name, description, type, minRole, announcementOnly },
  userId,
) {
  try {
    return await Channel.create({
      community: communityId,
      name,
      description,
      type,
      minRole,
      announcementOnly,
      createdBy: userId,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'A channel with that name already exists');
    }
    throw error;
  }
}
export async function updateChannel(communityId, channelId, { announcementOnly }) {
  if (!mongoose.isValidObjectId(channelId)) {
    throw new ApiError(404, 'Channel not found');
  }

  const channel = await Channel.findOne({ _id: channelId, community: communityId });

  if (!channel) {
    throw new ApiError(404, 'Channel not found');
  }

  if (channel.type === 'voice' || channel.team) {
    throw new ApiError(400, 'Only community text channels can be announcement channels');
  }

  channel.announcementOnly = announcementOnly;
  await channel.save();

  return channel;
}
export async function deleteChannel(communityId, channelId) {
  if (!mongoose.isValidObjectId(channelId)) {
    throw new ApiError(404, 'Channel not found');
  }

  const channel = await Channel.findOne({ _id: channelId, community: communityId });

  if (!channel) {
    throw new ApiError(404, 'Channel not found');
  }
    if (channel.team) {
    throw new ApiError(400, 'Delete team channels from the team');
  }

  // Voice and restricted channels can always go; one text channel open to everyone must remain.
  if (channel.type !== 'voice' && canAccessChannel('member', channel)) {
    const openTextCount = await Channel.countDocuments({
      community: communityId,
      type: { $ne: 'voice' },
      ...readableFilter('member'),
    });

    if (openTextCount <= 1) {
      throw new ApiError(400, 'A community must keep at least one text channel open to everyone');
    }
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await deletePollsWhere({ channel: channel._id }, session);
      await deleteSchedulesWhere({ channel: channel._id }, session);
      await Message.deleteMany({ channel: channel._id }, { session });
      await Channel.deleteOne({ _id: channel._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  return channel;
}