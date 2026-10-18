import mongoose from 'mongoose';
import Channel from '../models/Channel.js';
import ApiError from '../utils/ApiError.js';
import { canAccessChannel } from '../utils/channelAccess.js';

export async function requireChannel(req, res, next) {
  const { communityId, channelId } = req.params;

  if (!mongoose.isValidObjectId(channelId)) {
    throw new ApiError(404, 'Channel not found');
  }

  const channel = await Channel.findOne({ _id: channelId, community: communityId });

  if (!channel || !canAccessChannel(req.membership.role, channel)) {
    throw new ApiError(404, 'Channel not found');
  }

  req.channel = channel;
  next();
}