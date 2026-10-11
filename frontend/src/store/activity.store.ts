import { create } from 'zustand'
import * as activityService from '../services/activity.service'
import { getApiError } from '../utils/getApiError'
import type { ActivityEntry } from '../types/activity'

interface ActivityState {
  communityId: string | null
  entries: ActivityEntry[]
  hasMore: boolean
  isLoading: boolean
  isLoadingOlder: boolean
  error: string
  fetchActivity: (communityId: string) => Promise<void>
  loadOlder: () => Promise<void>
  receiveNew: (entry: ActivityEntry) => void
  reset: () => void
}

export const useActivityStore = create<ActivityState>()((set, get) => ({
  communityId: null,
  entries: [],
  hasMore: false,
  isLoading: false,
  isLoadingOlder: false,
  error: '',

  async fetchActivity(communityId) {
    set({
      communityId,
      entries: [],
      hasMore: false,
      isLoading: true,
      isLoadingOlder: false,
      error: '',
    })

    try {
      const page = await activityService.getActivity(communityId)
      if (get().communityId !== communityId) return
      set({ entries: page.entries, hasMore: page.hasMore, isLoading: false })
    } catch (error) {
      if (get().communityId !== communityId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async loadOlder() {
    const { communityId, entries, hasMore, isLoadingOlder } = get()
    if (!communityId || !hasMore || isLoadingOlder || entries.length === 0) return

    set({ isLoadingOlder: true, error: '' })

    try {
      const page = await activityService.getActivity(communityId, entries[entries.length - 1]._id)
      if (get().communityId !== communityId) return
      set((state) => ({
        entries: [...state.entries, ...page.entries],
        hasMore: page.hasMore,
        isLoadingOlder: false,
      }))
    } catch (error) {
      if (get().communityId !== communityId) return
      set({ error: getApiError(error).message, isLoadingOlder: false })
    }
  },

  receiveNew(entry) {
    set((state) =>
      state.communityId !== entry.community || state.entries.some((e) => e._id === entry._id)
        ? state
        : { entries: [entry, ...state.entries] },
    )
  },

  reset() {
    set({
      communityId: null,
      entries: [],
      hasMore: false,
      isLoading: false,
      isLoadingOlder: false,
      error: '',
    })
  },
}))