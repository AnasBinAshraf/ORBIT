import { create } from 'zustand'
import type { VoiceChannelSnapshot, VoiceParticipant, VoiceStatus } from '../types/voice'

interface VoiceState {
  // channelId -> people currently inside (everyone in the open community)
  participants: Record<string, VoiceParticipant[]>
  status: VoiceStatus
  activeCommunityId: string | null
  activeChannelId: string | null
  activeChannelName: string
  muted: boolean
  //userId -> loudness level 1 to 3. Missing means silent.
  speaking: Record<string, number>
  error: string
  syncParticipants: (channels: VoiceChannelSnapshot[]) => void
  setParticipants: (channelId: string, participants: VoiceParticipant[]) => void
  startConnecting: (communityId: string, channelId: string, channelName: string) => void
  setConnected: () => void
  setMuted: (muted: boolean) => void
  setSpeaking: (userId: string, level: number) => void
  setError: (error: string) => void
  endSession: () => void
  reset: () => void
}

const idleSession = {
  status: 'idle' as const,
  activeCommunityId: null,
  activeChannelId: null,
  activeChannelName: '',
  muted: false,
  speaking: {} as Record<string, number>,
}

export const useVoiceStore = create<VoiceState>()((set) => ({
  participants: {},
  error: '',
  ...idleSession,

  syncParticipants(channels) {
    set({
      participants: Object.fromEntries(channels.map((c) => [c.channelId, c.participants])),
    })
  },

  setParticipants(channelId, participants) {
    set((state) => {
      const next = { ...state.participants }

      if (participants.length === 0) delete next[channelId]
      else next[channelId] = participants

      return { participants: next }
    })
  },

  startConnecting(communityId, channelId, channelName) {
    set({
      status: 'connecting',
      activeCommunityId: communityId,
      activeChannelId: channelId,
      activeChannelName: channelName,
      muted: false,
      error: '',
    })
  },

  setConnected() {
    set({ status: 'connected' })
  },

  setMuted(muted) {
    set({ muted })
  },

    setSpeaking(userId, level) {
    set((state) => {
      const next = { ...state.speaking }

      if (level === 0) delete next[userId]
      else next[userId] = level

      return { speaking: next }
    })
  },

  setError(error) {
    set({ error })
  },

  // Ends the call but keeps the error, so the user can read why it ended.
  endSession() {
    set(idleSession)
  },

  reset() {
    set({ participants: {}, error: '', ...idleSession })
  },
}))