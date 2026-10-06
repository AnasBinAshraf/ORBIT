import { api } from './api'
import type { Community, CreateCommunityPayload } from '../types/community'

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