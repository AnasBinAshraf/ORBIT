import CommunityMember from '../models/CommunityMember.js';
import { getIO } from './index.js';
import { userRoom } from './rooms.js';

export async function emitCommunityUpdated(community) {
  try {
    const members = await CommunityMember.find({ community: community._id }).select('user');

    getIO()
      .to(members.map((member) => userRoom(member.user)))
      .emit('community:updated', { community });
  } catch (error) {
    console.error('Failed to emit community:updated:', error.message);
  }
}