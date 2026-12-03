import { create } from 'zustand'
import axios from 'axios'
import { useCommunityStore } from './community.store'
import { useChannelStore } from './channel.store'
import { persist } from 'zustand/middleware'
import * as authService from '../services/auth.service'
import type { LoginPayload, RegisterPayload, User } from '../types/auth'
import { useMessageStore } from './message.store'
import { useActivityStore } from './activity.store'
import { usePresenceStore } from './presence.store'
import { useConversationStore } from './conversation.store'
import { useNotificationStore } from './notification.store'
import { useVoiceStore } from './voice.store'
import { voiceClient } from '../services/voice.service'
import { updateSocketToken } from '../services/socket'
import { unsubscribeFromPush } from '../services/push.service'

interface AuthState {
  user: User | null
  token: string | null
  isCheckingAuth: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  checkAuth: () => Promise<void>
  logout: () => void
  setUser: (user: User) => void
  setToken: (token: string) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isCheckingAuth: true,

      async login(payload) {
        const { user, token } = await authService.login(payload)
        set({ user, token, isCheckingAuth: false })
      },

      async register(payload) {
        const { user, token } = await authService.register(payload)
        set({ user, token, isCheckingAuth: false })
      },

      async checkAuth() {
        const token = get().token

        if (!token) {
          set({ isCheckingAuth: false })
          return
        }

        try {
          const user = await authService.getMe()
          set({ user, isCheckingAuth: false })
                        } catch (error) {
            const isUnauthorized =
              axios.isAxiosError(error) && error.response?.status === 401

            if (isUnauthorized) {
              void unsubscribeFromPush(token).catch(() => {})
              useCommunityStore.getState().reset()
              useChannelStore.getState().reset()
              useMessageStore.getState().reset()
              useActivityStore.getState().reset()
              usePresenceStore.getState().reset()
              useConversationStore.getState().reset()
              useNotificationStore.getState().reset()
              useVoiceStore.getState().reset()
              voiceClient.leave()
              set({ user: null, token: null, isCheckingAuth: false })
            } else {
              set({ isCheckingAuth: false })
            }
          }
      },

      logout() {
        const token = get().token
        if (token) void unsubscribeFromPush(token).catch(() => {})
        useCommunityStore.getState().reset()
        useChannelStore.getState().reset()
        useMessageStore.getState().reset()
        useActivityStore.getState().reset()
        usePresenceStore.getState().reset()
        useConversationStore.getState().reset()
        useNotificationStore.getState().reset()
        useVoiceStore.getState().reset()
        voiceClient.leave()
        set({
          user: null,
          token: null,
          isCheckingAuth: false,
        })
      },
      setUser(user) {
        set({ user })
      },
      setToken(token) {
        updateSocketToken(token)
        set({ token })
      },
    }),
    {
      name: 'orbit-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
    },
  ),
)