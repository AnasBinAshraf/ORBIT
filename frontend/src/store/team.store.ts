import { create } from 'zustand'
import * as teamService from '../services/team.service'
import { getApiError } from '../utils/getApiError'
import type { Team } from '../types/team'

interface TeamState {
  communityId: string | null
  teams: Team[]
  isLoading: boolean
  error: string
  fetchTeams: (communityId: string) => Promise<void>
  refreshTeams: (communityId: string) => Promise<void>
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

  reset() {
    set({ communityId: null, teams: [], isLoading: false, error: '' })
  },
}))