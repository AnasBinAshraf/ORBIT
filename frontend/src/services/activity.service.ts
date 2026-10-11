import { api } from './api'
import type { ActivityPage } from '../types/activity'

export async function getActivity(communityId: string, before?: string): Promise<ActivityPage> {
  const { data } = await api.get<ActivityPage>(`/communities/${communityId}/activity`, {
    params: { before },
  })
  return data
}