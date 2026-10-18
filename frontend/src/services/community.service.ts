import { api } from './api'
import type {
  BannedUser,
  Community,
  CommunityMember,
  CreateCommunityPayload,
} from '../types/community'
export async function getCommunities(): Promise<Community[]> {
  const { data } = await api.get<{ communities: Community[] }>('/communities')
  return data.communities
}

export async function createCommunity(
  payload: CreateCommunityPayload,
): Promise<Community> {
  const { data } = await api.post<{ community: Community }>('/communities', payload)
  return data.community
}

export async function joinCommunity(code: string): Promise<Community> {
  const { data } = await api.post<{ community: Community }>('/communities/join', { code })
  return data.community
}

export async function leaveCommunity(communityId: string): Promise<void> {
  await api.delete(`/communities/${communityId}/members/me`)
}

export async function getInviteCode(communityId: string): Promise<string> {
  const { data } = await api.get<{ inviteCode: string }>(
    `/communities/${communityId}/invite-code`,
  )
  return data.inviteCode
}

export async function deleteCommunity(communityId: string): Promise<void> {
  await api.delete(`/communities/${communityId}`)
}

export async function getMembers(communityId: string): Promise<CommunityMember[]> {
  const { data } = await api.get<{ members: CommunityMember[] }>(
    `/communities/${communityId}/members`,
  )
  return data.members
}

export async function changeMemberRole(
  communityId: string,
  userId: string,
  role: 'admin' | 'moderator' | 'member',
): Promise<void> {
  await api.patch(`/communities/${communityId}/members/${userId}/role`, { role })
}

export async function transferOwnership(communityId: string, userId: string): Promise<void> {
  await api.patch(`/communities/${communityId}/owner`, { userId })
}


export async function kickMember(communityId: string, userId: string): Promise<void> {
  await api.delete(`/communities/${communityId}/members/${userId}`)
}

export async function banMember(
  communityId: string,
  userId: string,
  reason: string,
): Promise<void> {
  await api.post(`/communities/${communityId}/bans`, { userId, reason })
}

export async function getBans(communityId: string): Promise<BannedUser[]> {
  const { data } = await api.get<{ bans: BannedUser[] }>(`/communities/${communityId}/bans`)
  return data.bans
}

export async function unbanMember(communityId: string, userId: string): Promise<void> {
  await api.delete(`/communities/${communityId}/bans/${userId}`)
}