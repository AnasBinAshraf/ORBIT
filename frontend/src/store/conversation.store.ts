import { create } from 'zustand'
import * as conversationService from '../services/conversation.service'
import { getApiError } from '../utils/getApiError'
import type { Conversation, ConversationReceipt } from '../types/conversation'

interface ConversationState {
  conversations: Conversation[]
  isLoading: boolean
  error: string
  fetchConversations: () => Promise<void>
  addConversation: (conversation: Conversation) => void
  upsertConversation: (conversation: Conversation) => void
  removeConversation: (conversationId: string) => void
  patchConversation: (conversationId: string, patch: Partial<Conversation>) => void
  setBlocked: (userId: string, blocked: boolean) => void
  patchPartner: (userId: string, displayName: string) => void
  setReceipt: (conversationId: string, receipt: ConversationReceipt) => void
  acceptRequest: (conversationId: string) => Promise<void>
  declineRequest: (conversationId: string) => Promise<void>
  markRead: (conversationId: string) => Promise<void>
  reset: () => void
}

function byNewest(a: Conversation, b: Conversation) {
  return (
    new Date(b.lastMessageAt ?? 0).getTime() - new Date(a.lastMessageAt ?? 0).getTime()
  )
}

export const useConversationStore = create<ConversationState>()((set, get) => ({
  conversations: [],
  isLoading: false,
  error: '',

  async fetchConversations() {
    set({ isLoading: true, error: '' })

    try {
      const conversations = await conversationService.getConversations()
      set({ conversations, isLoading: false })
    } catch (error) {
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  addConversation(conversation) {
    set((state) =>
      state.conversations.some((c) => c._id === conversation._id)
        ? state
        : { conversations: [conversation, ...state.conversations] },
    )
  },

  upsertConversation(conversation) {
    set((state) => ({
      conversations: [
        conversation,
        ...state.conversations.filter((c) => c._id !== conversation._id),
      ].sort(byNewest),
    }))
  },

  removeConversation(conversationId) {
    set((state) => ({
      conversations: state.conversations.filter((c) => c._id !== conversationId),
    }))
  },

  patchConversation(conversationId, patch) {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c._id === conversationId ? { ...c, ...patch } : c,
      ),
    }))
  },

  patchPartner(userId, displayName) {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        const partner = c.user

        return partner && partner.userId === userId
          ? { ...c, user: { ...partner, displayName } }
          : c
      }),
    }))
  },

    setBlocked(userId, blocked) {
    set((state) => ({
      conversations: state.conversations
        .filter(
          (c) =>
            !(blocked && c.status === 'pending' && !c.requestedByMe && c.user?.userId === userId),
        )
        .map((c) => (c.user?.userId === userId ? { ...c, blockedByMe: blocked } : c)),
    }))
  },
  setReceipt(conversationId, receipt) {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c._id === conversationId ? { ...c, otherReceipt: receipt } : c,
      ),
    }))
  },
  async acceptRequest(conversationId) {
    const conversation = await conversationService.acceptConversation(conversationId)
    get().upsertConversation(conversation)
  },

  async declineRequest(conversationId) {
    await conversationService.declineConversation(conversationId)
    get().removeConversation(conversationId)
  },

  async markRead(conversationId) {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c._id === conversationId ? { ...c, unreadCount: 0 } : c,
      ),
    }))

    try {
      await conversationService.markConversationRead(conversationId)
    } catch {
      // Not critical: the next list refresh or live update corrects the count.
    }
  },

  reset() {
    set({ conversations: [], isLoading: false, error: '' })
  },
}))