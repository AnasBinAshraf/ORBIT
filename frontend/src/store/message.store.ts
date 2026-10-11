import { create } from 'zustand'
import * as messageService from '../services/message.service'
import { getApiError } from '../utils/getApiError'
import type { Message } from '../types/message'

interface MessageState {
  channelId: string | null
  messages: Message[]
  hasMore: boolean
  isLoading: boolean
  isLoadingOlder: boolean
  error: string
  fetchMessages: (communityId: string, channelId: string) => Promise<void>
  loadOlder: (communityId: string) => Promise<void>
  sendMessage: (communityId: string, channelId: string, content: string) => Promise<void>
  editMessage: (
    communityId: string,
    channelId: string,
    messageId: string,
    content: string,
  ) => Promise<void>
  deleteMessage: (communityId: string, channelId: string, messageId: string) => Promise<void>
  receiveNew: (message: Message) => void
  receiveEdit: (message: Message) => void
  receiveDelete: (channelId: string, messageId: string) => void
  reset: () => void
}

export const useMessageStore = create<MessageState>()((set, get) => ({
  channelId: null,
  messages: [],
  hasMore: false,
  isLoading: false,
  isLoadingOlder: false,
  error: '',

  async fetchMessages(communityId, channelId) {
    set({
      channelId,
      messages: [],
      hasMore: false,
      isLoading: true,
      isLoadingOlder: false,
      error: '',
    })

    try {
      const page = await messageService.getMessages(communityId, channelId)
      if (get().channelId !== channelId) return
      set({ messages: [...page.messages].reverse(), hasMore: page.hasMore, isLoading: false })
    } catch (error) {
      if (get().channelId !== channelId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async loadOlder(communityId) {
    const { channelId, messages, hasMore, isLoadingOlder } = get()
    if (!channelId || !hasMore || isLoadingOlder || messages.length === 0) return

    set({ isLoadingOlder: true, error: '' })

    try {
      const page = await messageService.getMessages(communityId, channelId, messages[0]._id)
      if (get().channelId !== channelId) return
      set((state) => ({
        messages: [...[...page.messages].reverse(), ...state.messages],
        hasMore: page.hasMore,
        isLoadingOlder: false,
      }))
    } catch (error) {
      if (get().channelId !== channelId) return
      set({ error: getApiError(error).message, isLoadingOlder: false })
    }
  },

  async sendMessage(communityId, channelId, content) {
    const message = await messageService.sendMessage(communityId, channelId, content)

    if (get().channelId !== channelId) return
    set((state) =>
      state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  async editMessage(communityId, channelId, messageId, content) {
    const updated = await messageService.editMessage(communityId, channelId, messageId, content)

    if (get().channelId !== channelId) return
    set((state) => ({
      messages: state.messages.map((m) => (m._id === messageId ? updated : m)),
    }))
  },

  async deleteMessage(communityId, channelId, messageId) {
    await messageService.deleteMessage(communityId, channelId, messageId)

    if (get().channelId !== channelId) return
    set((state) => ({ messages: state.messages.filter((m) => m._id !== messageId) }))
  },

  receiveNew(message) {
    set((state) =>
      state.channelId !== message.channel || state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  receiveEdit(message) {
    set((state) =>
      state.channelId !== message.channel
        ? state
        : { messages: state.messages.map((m) => (m._id === message._id ? message : m)) },
    )
  },

  receiveDelete(channelId, messageId) {
    set((state) =>
      state.channelId !== channelId
        ? state
        : { messages: state.messages.filter((m) => m._id !== messageId) },
    )
  },

  reset() {
    set({
      channelId: null,
      messages: [],
      hasMore: false,
      isLoading: false,
      isLoadingOlder: false,
      error: '',
    })
  },
}))