import { emitMemberLeft, removeUserFromCommunityRooms } from './member.events.js';
import { emitCommunityRemoved } from './user.events.js';
import { removeFromVoice } from './voice.events.js';

export async function evictMember(communityId, userId) {
  emitMemberLeft(communityId, userId);
  emitCommunityRemoved([userId], communityId);
  await removeFromVoice(communityId, userId);
  await removeUserFromCommunityRooms(communityId, userId);
}