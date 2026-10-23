import { api } from './api'
import type { EditableTeamRole, Team, TeamInput, TeamMember } from '../types/team'

export async function getTeams(communityId: string): Promise<Team[]> {
  const { data } = await api.get<{ teams: Team[] }>(`/communities/${communityId}/teams`)
  return data.teams
}

export async function createTeam(communityId: string, payload: TeamInput): Promise<Team> {
  const { data } = await api.post<{ team: Team }>(`/communities/${communityId}/teams`, payload)
  return data.team
}

export async function getTeamMembers(communityId: string, teamId: string): Promise<TeamMember[]> {
  const { data } = await api.get<{ members: TeamMember[] }>(
    `/communities/${communityId}/teams/${teamId}/members`,
  )
  return data.members
}

export async function addTeamMember(
  communityId: string,
  teamId: string,
  userId: string,
): Promise<TeamMember> {
  const { data } = await api.post<{ member: TeamMember }>(
    `/communities/${communityId}/teams/${teamId}/members`,
    { userId },
  )
  return data.member
}

export async function changeTeamMemberRole(
  communityId: string,
  teamId: string,
  userId: string,
  role: EditableTeamRole,
): Promise<TeamMember> {
  const { data } = await api.patch<{ member: TeamMember }>(
    `/communities/${communityId}/teams/${teamId}/members/${userId}/role`,
    { role },
  )
  return data.member
}

export async function removeTeamMember(
  communityId: string,
  teamId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/communities/${communityId}/teams/${teamId}/members/${userId}`)
}

export async function leaveTeam(communityId: string, teamId: string): Promise<void> {
  await api.delete(`/communities/${communityId}/teams/${teamId}/members/me`)
}

export async function setTeamLeader(
  communityId: string,
  teamId: string,
  userId: string,
): Promise<void> {
  await api.put(`/communities/${communityId}/teams/${teamId}/leader`, { userId })
}