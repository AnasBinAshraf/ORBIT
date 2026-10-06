import { create } from 'zustand'
import * as communityService from '../services/community.service'
import { getApiError } from '../utils/getApiError'
import type { Community, CreateCommunityPayload } from '../types/community'

interface CommunityState {
  communities: Community[]
  isLoading: boolean
  error: string
  fetchCommunities: () => Promise<void>
  createCommunity: (payload: CreateCommunityPayload) => Promise<Community>
  reset: () => void
}

export const useCommunityStore = create<CommunityState>()((set) => ({
  communities: [],
  isLoading: false,
  error: '',

  async fetchCommunities() {
    set({ isLoading: true, error: '' })

    try {
      const communities = await communityService.getCommunities()
      set({ communities, isLoading: false })
    } catch (error) {
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async createCommunity(payload) {
    const created = await communityService.createCommunity(payload)
    const community: Community = { ...created, role: 'owner' }

    set((state) => ({ communities: [...state.communities, community] }))
    return community
  },

  reset() {
    set({ communities: [], isLoading: false, error: '' })
  },
}))