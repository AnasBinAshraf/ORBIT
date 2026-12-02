import { create } from 'zustand'
import * as channelService from '../services/channel.service'
import { getApiError } from '../utils/getApiError'
import { UNREAD_CAP } from '../utils/unread'
import type { Channel, CreateChannelPayload } from '../types/channel'

interface ChannelState {
  communityId: string | null
  channels: Channel[]
  // The channel currently open on screen. It never collects unread badges.
  activeChannelId: string | null
  isLoading: boolean
  error: string
  fetchChannels: (communityId: string) => Promise<void>
  refreshChannels: (communityId: string) => Promise<void>
  createChannel: (communityId: string, payload: CreateChannelPayload) => Promise<Channel>
  deleteChannel: (communityId: string, channelId:string) => Promise<void>
  setActiveChannel: (channelId: string | null) => void
  setAnnouncementOnly: (
    communityId: string,
    channelId: string,
    announcementOnly: boolean,
  ) => Promise<void>
  patchChannel: (communityId: string, channelId: string, patch: Partial<Channel>) => void
  bumpUnread: (communityId: string, channelId: string) => void
  markRead: (communityId: string, channelId: string, seen?: boolean) => Promise<void>
  reset: () => void
}

export const useChannelStore = create<ChannelState>()((set, get) => ({
  communityId: null,
  channels: [],
  activeChannelId: null,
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

    async refreshChannels(communityId) {
    try {
      const channels = await channelService.getChannels(communityId)
      if (get().communityId !== communityId) return
      set({ channels })
    } catch {
      return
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
  async setAnnouncementOnly(communityId, channelId, announcementOnly) {
    const channel = await channelService.updateChannel(communityId, channelId, announcementOnly)
    get().patchChannel(communityId, channelId, { announcementOnly: channel.announcementOnly })
  },

  patchChannel(communityId, channelId, patch) {
    set((state) =>
      state.communityId !== communityId
        ? state
        : { channels: state.channels.map((c) => (c._id === channelId ? { ...c, ...patch } : c)) },
    )
  },
  setActiveChannel(channelId) {
    set({ activeChannelId: channelId })
  },

  // One more unread message arrived. Stops one past the cap, matching the server.
  bumpUnread(communityId, channelId) {
    set((state) =>
      state.communityId !== communityId
        ? state
        : {
            channels: state.channels.map((c) =>
              c._id === channelId
                ? { ...c, unreadCount: Math.min((c.unreadCount ?? 0) + 1, UNREAD_CAP + 1) }
                : c,
            ),
          },
    )
  },

  async markRead(communityId, channelId, seen = false) {
    set((state) =>
      state.communityId !== communityId
        ? state
        : {
            channels: state.channels.map((c) =>
              c._id === channelId ? { ...c, unreadCount: 0 } : c,
            ),
          },
    )

    try {
      await channelService.markChannelRead(communityId, channelId, seen)
    } catch {
      // Not critical: the next channel list fetch corrects the count.
    }
  },

  reset() {
    set({ communityId: null, channels: [], activeChannelId: null, isLoading: false, error: '' })
  },
}))