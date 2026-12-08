import { create } from 'zustand'
import type {
  VoiceChannelSnapshot,
  VoiceParticipant,
  VoiceStatus,
  VoiceVideoSource,
} from '../types/voice'

interface VoiceState {
  // channelId -> people currently inside (everyone in the open community)
  participants: Record<string, VoiceParticipant[]>
  status: VoiceStatus
  activeCommunityId: string | null
  activeChannelId: string | null
  activeChannelName: string
  muted: boolean
  // userId -> loudness level 1 to 3. Missing means silent.
  speaking: Record<string, number>
  // What we are sharing right now, and the stream behind our own preview.
  video: VoiceVideoSource | null
  localVideoStream: MediaStream | null
  // userId -> incoming video. participants[].video decides whether it is shown.
  remoteVideoStreams: Record<string, MediaStream>
  error: string
  syncParticipants: (channels: VoiceChannelSnapshot[]) => void
  setParticipants: (channelId: string, participants: VoiceParticipant[]) => void
  setParticipantVideo: (
    channelId: string,
    userId: string,
    video: VoiceVideoSource | null,
  ) => void
  startConnecting: (communityId: string | null, channelId: string, channelName: string) => void
  setConnected: () => void
  setMuted: (muted: boolean) => void
  setSpeaking: (userId: string, level: number) => void
  setLocalVideo: (video: VoiceVideoSource | null, stream: MediaStream | null) => void
  setRemoteVideo: (userId: string, stream: MediaStream | null) => void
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
  video: null as VoiceVideoSource | null,
  localVideoStream: null as MediaStream | null,
  remoteVideoStreams: {} as Record<string, MediaStream>,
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

  setParticipantVideo(channelId, userId, video) {
    set((state) => {
      const people = state.participants[channelId]

      if (!people) return state

      return {
        participants: {
          ...state.participants,
          [channelId]: people.map((p) => (p.userId === userId ? { ...p, video } : p)),
        },
      }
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

  setLocalVideo(video, stream) {
    set({ video, localVideoStream: stream })
  },

  setRemoteVideo(userId, stream) {
    set((state) => {
      const next = { ...state.remoteVideoStreams }

      if (stream) next[userId] = stream
      else delete next[userId]

      return { remoteVideoStreams: next }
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