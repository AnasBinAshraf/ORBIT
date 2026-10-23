import { create } from 'zustand'
import * as teamService from '../services/team.service'
import { getApiError } from '../utils/getApiError'
import type { Team, TeamInput } from '../types/team'

interface TeamState {
  communityId: string | null
  teams: Team[]
  isLoading: boolean
  error: string
  fetchTeams: (communityId: string) => Promise<void>
  refreshTeams: (communityId: string) => Promise<void>
  createTeam: (communityId: string, payload: TeamInput) => Promise<Team>
  updateTeam: (communityId: string, teamId: string, payload: Partial<TeamInput>) => Promise<Team>
  deleteTeam: (communityId: string, teamId: string) => Promise<void>
  reset: () => void
}

export const useTeamStore = create<TeamState>()((set, get) => ({
  communityId: null,
  teams: [],
  isLoading: false,
  error: '',

  async fetchTeams(communityId) {
    set({ communityId, teams: [], isLoading: true, error: '' })

    try {
      const teams = await teamService.getTeams(communityId)
      if (get().communityId !== communityId) return
      set({ teams, isLoading: false })
    } catch (error) {
      if (get().communityId !== communityId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async refreshTeams(communityId) {
    try {
      const teams = await teamService.getTeams(communityId)
      if (get().communityId !== communityId) return
      set({ teams })
    } catch {
      return
    }
  },

  async createTeam(communityId, payload) {
    const team = await teamService.createTeam(communityId, payload)

    if (get().communityId === communityId) {
      set((state) => ({
        teams: [...state.teams.filter((t) => t._id !== team._id), team].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      }))
    }

    return team
  },

  async updateTeam(communityId, teamId, payload) {
    const team = await teamService.updateTeam(communityId, teamId, payload)

    if (get().communityId === communityId) {
      set((state) => ({
        teams: state.teams
          .map((t) => (t._id === team._id ? team : t))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
    }

    return team
  },

  async deleteTeam(communityId, teamId) {
    await teamService.deleteTeam(communityId, teamId)

    if (get().communityId === communityId) {
      set((state) => ({ teams: state.teams.filter((t) => t._id !== teamId) }))
    }
  },

  reset() {
    set({ communityId: null, teams: [], isLoading: false, error: '' })
  },
}))