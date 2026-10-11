import { create } from 'zustand'

interface PresenceState {
  online: Record<string, true>
  setOnline: (userIds: string[]) => void
  setStatus: (userId: string, status: 'online' | 'offline') => void
  reset: () => void
}

export const usePresenceStore = create<PresenceState>()((set) => ({
  online: {},

  setOnline(userIds) {
    set({ online: Object.fromEntries(userIds.map((id) => [id, true as const])) })
  },

  setStatus(userId, status) {
    set((state) => {
      if (status === 'online') {
        return state.online[userId] ? state : { online: { ...state.online, [userId]: true } }
      }

      if (!state.online[userId]) return state
      const next = { ...state.online }
      delete next[userId]
      return { online: next }
    })
  },

  reset() {
    set({ online: {} })
  },
}))