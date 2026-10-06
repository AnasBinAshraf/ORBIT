import Channel from '../models/Channel.js';

export async function getChannels(communityId) {
  return Channel.find({ community: communityId }).sort({ createdAt: 1 });
}