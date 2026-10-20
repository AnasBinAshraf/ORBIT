import { create } from 'zustand'
import * as blockService from '../services/block.service'
import { getApiError } from '../utils/getApiError'
import { useAuthStore } from './auth.store'
import { useConversationStore } from './conversation.store'
import type { BlockedUser } from '../types/block'

interface BlockState {
  users: BlockedUser[]
  isLoaded: boolean
  isLoading: boolean
  error: string
  fetchBlocked: () => Promise<void>
  blockUser: (userId: string) => Promise<void>
  unblockUser: (userId: string) => Promise<void>
  reset: () => void
}

const initial = {
  users: [] as BlockedUser[],
  isLoaded: false,
  isLoading: false,
  error: '',
}

export const useBlockStore = create<BlockState>()((set, get) => ({
  ...initial,

  async fetchBlocked() {
    set({ isLoading: true, error: '' })

    try {
      const users = await blockService.getBlockedUsers()
      set({ users, isLoaded: true, isLoading: false })
    } catch (error) {
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async blockUser(userId) {
    await blockService.blockUser(userId)
    useConversationStore.getState().setBlocked(userId, true)
    await get().fetchBlocked()
  },

  async unblockUser(userId) {
    await blockService.unblockUser(userId)
    set((state) => ({ users: state.users.filter((u) => u.userId !== userId) }))
    useConversationStore.getState().setBlocked(userId, false)
  },

  reset() {
    set(initial)
  },
}))

useAuthStore.subscribe((state, previous) => {
  if (state.user?._id !== previous.user?._id) useBlockStore.getState().reset()
})