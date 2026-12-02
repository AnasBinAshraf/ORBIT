import { api } from './api'
import type {
  BannedUser,
  Community,
  CommunityDetails,
  CommunityMember,
  CommunityPreviewResult,
  CommunityProfileInfo,
  CommunitySearchPage,
  CommunityVisibility,
  CreateCommunityPayload,
  JoinMode,
  JoinRequestUser,
  JoinResult,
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

export async function previewCommunity(code: string): Promise<CommunityPreviewResult> {
  const { data } = await api.post<CommunityPreviewResult>('/communities/preview', { code })
  return data
}

export async function joinCommunity(code: string): Promise<JoinResult> {
  const response = await api.post('/communities/join', { code })

  if (response.status === 202) {
    return { status: 'pending', community: response.data.community }
  }

  return { status: 'joined', community: response.data.community }
}
export async function joinPublicCommunity(communityId: string): Promise<JoinResult> {
  const response = await api.post(`/communities/${communityId}/join-public`)

  if (response.status === 202) {
    return { status: 'pending', community: response.data.community }
  }

  return { status: 'joined', community: response.data.community }
}

export async function searchCommunities(
  q: string,
  offset: number,
): Promise<CommunitySearchPage> {
  const { data } = await api.get<CommunitySearchPage>('/communities/search', {
    params: { q, offset },
  })
  return data
}

export async function updateVisibility(
  communityId: string,
  visibility: CommunityVisibility,
): Promise<CommunityVisibility> {
  const { data } = await api.patch<{ visibility: CommunityVisibility }>(
    `/communities/${communityId}/settings`,
    { visibility },
  )
  return data.visibility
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

export async function getJoinRequests(communityId: string): Promise<JoinRequestUser[]> {
  const { data } = await api.get<{ requests: JoinRequestUser[] }>(
    `/communities/${communityId}/join-requests`,
  )
  return data.requests
}

export async function approveJoinRequest(communityId: string, userId: string): Promise<void> {
  await api.post(`/communities/${communityId}/join-requests/${userId}/approve`)
}

export async function rejectJoinRequest(communityId: string, userId: string): Promise<void> {
  await api.post(`/communities/${communityId}/join-requests/${userId}/reject`)
}

export async function updateJoinMode(
  communityId: string,
  joinMode: JoinMode,
): Promise<JoinMode> {
  const { data } = await api.patch<{ joinMode: JoinMode }>(
    `/communities/${communityId}/settings`,
    { joinMode },
  )
  return data.joinMode
}


export async function getCommunityProfile(communityId: string): Promise<CommunityProfileInfo> {
  const { data } = await api.get<CommunityProfileInfo>(`/communities/${communityId}/profile`)
  return data
}

export async function updateCommunityDetails(
  communityId: string,
  changes: { name?: string; description?: string },
): Promise<CommunityDetails> {
  const { data } = await api.patch<{ community: CommunityDetails }>(
    `/communities/${communityId}`,
    changes,
  )
  return data.community
}

export async function uploadCommunityIcon(
  communityId: string,
  file: File,
): Promise<CommunityDetails> {
  const form = new FormData()
  form.append('file', file)

  const { data } = await api.put<{ community: CommunityDetails }>(
    `/communities/${communityId}/icon`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data.community
}

export async function removeCommunityIcon(communityId: string): Promise<CommunityDetails> {
  const { data } = await api.delete<{ community: CommunityDetails }>(
    `/communities/${communityId}/icon`,
  )
  return data.community
}