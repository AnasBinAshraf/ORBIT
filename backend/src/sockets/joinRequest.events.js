import CommunityMember from '../models/CommunityMember.js';
import { getIO } from './index.js';
import { userRoom } from './rooms.js';

async function emitToStaff(communityId, event, payload) {
  try {
    const staff = await CommunityMember.find({
      community: communityId,
      role: { $in: ['owner', 'admin'] },
    }).select('user');

    getIO()
      .to(staff.map((member) => userRoom(member.user)))
      .emit(event, payload);
  } catch (error) {
    console.error(`Failed to emit ${event}:`, error.message);
  }
}

export function emitJoinRequestNew(communityId, request) {
  return emitToStaff(communityId, 'join-request:new', {
    communityId: String(communityId),
    request,
  });
}

export function emitJoinRequestResolved(communityId, userId) {
  return emitToStaff(communityId, 'join-request:resolved', {
    communityId: String(communityId),
    userId: String(userId),
  });
}