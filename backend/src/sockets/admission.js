import { getCommunityMember } from '../services/community.service.js';
import { logActivity } from '../utils/logActivity.js';
import { emitMemberJoined } from './member.events.js';

export async function announceMemberJoined(communityId, userId) {
  try {
    const member = await getCommunityMember(communityId, userId);
    if (member) emitMemberJoined(communityId, member);
  } catch (error) {
    console.error('Failed to broadcast member join:', error.message);
  }

  await logActivity(communityId, 'member_joined', userId);
}