import { create } from 'zustand'
import * as communityService from '../services/community.service'
import { getApiError } from '../utils/getApiError'
import type { Community, CreateCommunityPayload, JoinResult } from '../types/community'
import { UNREAD_CAP } from '../utils/unread'

interface CommunityState {
  communities: Community[]
  isLoading: boolean
  error: string
  fetchCommunities: () => Promise<void>
  createCommunity: (payload: CreateCommunityPayload) => Promise<Community>
  joinCommunity: (code: string) => Promise<JoinResult>
  joinPublicCommunity: (communityId: string) => Promise<JoinResult>
  leaveCommunity: (communityId: string) => Promise<void>
  deleteCommunity: (communityId: string) => Promise<void>
  transferOwnership: (communityId: string, userId: string) => Promise<void>
  addCommunity: (community: Community) => void
  patchCommunity: (communityId: string, patch: Partial<Community>) => void
  removeCommunity: (communityId: string) => void
  bumpUnread: (communityId: string) => void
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
      set({ error: getApiError(error).message,isLoading: false })
    }
  },

  async createCommunity(payload) {
    const created = await communityService.createCommunity(payload)
    const community: Community = { ...created,role: 'owner' }

    set((state) => ({ communities: [...state.communities, community] }))
    return community
  },

  async joinCommunity(code) {
    const result = await communityService.joinCommunity(code)

    if (result.status === 'joined') {
      const { community } = result

      set((state) =>
        state.communities.some((c) => c._id === community._id)
          ? state
          : { communities: [...state.communities, community] },
      )
    }

    return result
  },
  async joinPublicCommunity(communityId) {
    const result = await communityService.joinPublicCommunity(communityId)

    if (result.status === 'joined') {
      const { community } = result

      set((state) =>
        state.communities.some((c) => c._id === community._id)
          ? state
          : { communities: [...state.communities, community] },
      )
    }

    return result
  },
  async leaveCommunity(communityId) {
    await communityService.leaveCommunity(communityId)

    set((state) => ({
      communities: state.communities.filter((c) => c._id !== communityId),
    }))
  },

  async deleteCommunity(communityId) {
    await communityService.deleteCommunity(communityId)

    set((state) => ({
      communities: state.communities.filter((c) => c._id !== communityId),
    }))
  },

  async transferOwnership(communityId, userId) {
    await communityService.transferOwnership(communityId, userId)

    set((state) => ({
      communities: state.communities.map((c) =>
        c._id === communityId ? { ...c, owner: userId, role: 'admin' } : c,
      ),
    }))
  },

    patchCommunity(communityId, patch) {
    set((state) => ({
      communities: state.communities.map((c) => (c._id === communityId ? { ...c, ...patch } : c)),
    }))
  },

  removeCommunity(communityId) {
    set((state) => ({
      communities: state.communities.filter((c) => c._id !== communityId),
    }))
  },

    bumpUnread(communityId) {
    set((state) => ({
      communities: state.communities.map((c) =>
        c._id === communityId
          ? { ...c, unreadCount: Math.min((c.unreadCount ?? 0) + 1, UNREAD_CAP + 1) }
          : c,
      ),
    }))
  },

    addCommunity(community) {
    set((state) =>
      state.communities.some((c) => c._id === community._id)
        ? state
        : { communities: [...state.communities, community] },
    )
  },

  reset() {
    set({ communities: [], isLoading: false, error: '' })
  },
}))