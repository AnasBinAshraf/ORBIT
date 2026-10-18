import CommunityMember from '../models/CommunityMember.js';
import { getIO } from './index.js';
import { communityRoom, userRoom } from './rooms.js';
import { rolesWithAccess } from '../utils/channelAccess.js';

export async function emitActivityNew(entry) {
  try {
    const minRole = entry.meta?.minRole ?? 'member';
    const target = getIO().to(communityRoom(entry.community));

    if (minRole === 'member') {
      target.emit('activity:new', { entry });
      return;
    }

    const blocked = await CommunityMember.find({
      community: entry.community,
      role: { $nin: rolesWithAccess(minRole) },
    }).select('user');

    target.except(blocked.map((member) => userRoom(member.user))).emit('activity:new', { entry });
  } catch (error) {
    console.error('Failed to emit activity:new:', error.message);
  }
}