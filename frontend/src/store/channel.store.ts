import { create } from 'zustand'
import * as channelService from '../services/channel.service'
import { getApiError } from '../utils/getApiError'
import type { Channel, CreateChannelPayload } from '../types/channel'

interface ChannelState {
  communityId: string | null
  channels: Channel[]
  isLoading: boolean
  error: string
  fetchChannels: (communityId: string) => Promise<void>
  createChannel: (communityId: string, payload: CreateChannelPayload) => Promise<Channel>
  deleteChannel: (communityId: string, channelId: string) => Promise<void>
  reset: () => void
}

export const useChannelStore = create<ChannelState>()((set, get) => ({
  communityId: null,
  channels: [],
  isLoading: false,
  error: '',

  async fetchChannels(communityId) {
    set({ communityId, channels: [], isLoading: true, error: '' })

    try {
      const channels = await channelService.getChannels(communityId)
      if (get().communityId !== communityId) return
      set({ channels, isLoading: false })
    } catch (error) {
      if (get().communityId !== communityId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async createChannel(communityId, payload) {
    const channel = await channelService.createChannel(communityId, payload)

    if (get().communityId === communityId) {
      set((state) => ({ channels: [...state.channels, channel] }))
    }
    return channel
  },

  async deleteChannel(communityId, channelId) {
    await channelService.deleteChannel(communityId, channelId)
    set((state) => ({ channels: state.channels.filter((c) => c._id !== channelId) }))
  },

  reset() {
    set({ communityId: null, channels: [], isLoading: false, error: '' })
  },
}))