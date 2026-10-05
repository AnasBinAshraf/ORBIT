import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as authService from '../services/auth.service'
import type { LoginPayload, RegisterPayload, User } from '../types/auth'

interface AuthState {
  user: User | null
  token: string | null
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,

      async login(payload) {
        const { user, token } = await authService.login(payload)
        set({ user, token })
      },

      async register(payload) {
        const { user, token } = await authService.register(payload)
        set({ user, token })
      },

      logout() {
        set({ user: null, token: null })
      },
    }),
    {
      name: 'orbit-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    },
  ),
)