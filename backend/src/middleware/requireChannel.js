import mongoose from 'mongoose';
import Channel from '../models/Channel.js';
import TeamMember from '../models/TeamMember.js';
import ApiError from '../utils/ApiError.js';
import { canAccessChannel } from '../utils/channelAccess.js';

export async function requireChannel(req, res, next) {
  const { communityId, channelId } = req.params;

  if (!mongoose.isValidObjectId(channelId)) {
    throw new ApiError(404, 'Channel not found');
  }

  const channel = await Channel.findOne({ _id: channelId, community: communityId });
  const teamMember = channel?.team
    ? await TeamMember.findOne({ team: channel.team, user: req.user.id }).select('role')
    : null;
  const teamIds = teamMember ? new Set([String(channel.team)]) : undefined;

  if (!channel || !canAccessChannel(req.membership.role, channel, teamIds)) {
    throw new ApiError(404, 'Channel not found');
  }

  req.channel = channel;
  req.teamRole = teamMember?.role ?? null;
  next();
}