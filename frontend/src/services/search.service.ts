import { api } from './api'
import type { SearchPage } from '../types/search'

interface SearchParams {
  q: string
  channelId?: string
  before?: string
}

export async function searchMessages(
  communityId: string,
  params: SearchParams,
): Promise<SearchPage> {
  const { data } = await api.get<SearchPage>(`/communities/${communityId}/search`, { params })
  return data
}