import { api } from './api'
import type { Team } from '../types/team'

export async function getTeams(communityId: string): Promise<Team[]> {
  const { data } = await api.get<{ teams: Team[] }>(`/communities/${communityId}/teams`)
  return data.teams
}