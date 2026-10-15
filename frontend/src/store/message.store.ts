import { create } from 'zustand'
import * as messageService from '../services/message.service'
import { getApiError } from '../utils/getApiError'
import type { Message, MessageScope, Reaction } from '../types/message'

interface MessageState {
  scopeId: string | null
  basePath: string | null
  messages: Message[]
  hasMore: boolean
  isLoading: boolean
  isLoadingOlder: boolean
  error: string
  fetchMessages: (scope: MessageScope) => Promise<void>
  loadOlder: () => Promise<void>
  sendMessage: (scope: MessageScope, content: string) => Promise<void>
  sendAttachment: (scope: MessageScope, file: File, content: string) => Promise<void>
  editMessage: (scope: MessageScope, messageId: string, content: string) => Promise<void>
  deleteMessage: (scope: MessageScope, messageId:string) => Promise<void>
  toggleReaction: (scope: MessageScope, messageId: string, emoji: string) => Promise<void>
  receiveNew: (message: Message) => void
  receiveEdit: (message: Message) => void
  receiveDelete: (scopeId: string, messageId: string) => void
  receiveReaction: (scopeId: string, messageId: string, reactions: Reaction[]) => void
  reset: () => void
}

// A message belongs to exactly one place: a channel or a conversation.
function getScopeId(message: Message) {
  return message.channel ?? message.conversation ?? null
}

export const useMessageStore = create<MessageState>()((set, get) => ({
  scopeId: null,
  basePath: null,
  messages: [],
  hasMore: false,
  isLoading: false,
  isLoadingOlder: false,
  error: '',

  async fetchMessages(scope) {
    set({
      scopeId: scope.id,
      basePath: scope.basePath,
      messages: [],
      hasMore: false,
      isLoading: true,
      isLoadingOlder: false,
      error: '',
    })

    try {
      const page = await messageService.getMessages(scope.basePath)
      if (get().scopeId !== scope.id) return
      set({ messages: [...page.messages].reverse(), hasMore: page.hasMore, isLoading: false })
    } catch (error) {
      if (get().scopeId !== scope.id) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async loadOlder() {
    const { scopeId, basePath, messages, hasMore,isLoadingOlder } = get()
    if (!scopeId || !basePath || !hasMore || isLoadingOlder || messages.length === 0) return

    set({ isLoadingOlder: true, error: '' })

    try {
      const page = await messageService.getMessages(basePath, messages[0]._id)
      if (get().scopeId !== scopeId) return
      set((state) => ({
        messages: [...[...page.messages].reverse(), ...state.messages],
        hasMore: page.hasMore,
        isLoadingOlder: false,
      }))
    } catch (error) {
      if (get().scopeId !== scopeId) return
      set({ error: getApiError(error).message, isLoadingOlder: false })
    }
  },

  async sendMessage(scope, content) {
    const message = await messageService.sendMessage(scope.basePath, content)

    if (get().scopeId !== scope.id) return
    set((state) =>
      state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  async sendAttachment(scope, file, content) {
    const message = await messageService.sendAttachment(scope.basePath, file, content)

    if (get().scopeId !== scope.id) return
    set((state) =>
      state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  async editMessage(scope, messageId, content) {
    const updated = await messageService.editMessage(scope.basePath, messageId, content)

    if (get().scopeId !== scope.id) return
    set((state) => ({
      messages: state.messages.map((m) => (m._id === messageId ? updated : m)),
    }))
  },

  async deleteMessage(scope, messageId) {
    await messageService.deleteMessage(scope.basePath, messageId)

    if (get().scopeId !== scope.id) return
    set((state) => ({ messages: state.messages.filter((m) => m._id !== messageId) }))
  },

  async toggleReaction(scope, messageId, emoji) {
    const updated = await messageService.toggleReaction(scope.basePath, messageId, emoji)

    get().receiveReaction(scope.id, messageId, updated.reactions)
  },

  receiveNew(message) {
    const target = getScopeId(message)

    set((state) =>
      !target || state.scopeId !== target || state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  receiveEdit(message) {
    const target = getScopeId(message)

    set((state) =>
      !target || state.scopeId !== target
        ? state
        : { messages: state.messages.map((m) => (m._id === message._id ? message : m)) },
    )
  },

  receiveDelete(scopeId, messageId) {
    set((state) =>
      state.scopeId !== scopeId
        ? state
        : { messages: state.messages.filter((m) => m._id !== messageId) },
    )
  },

  // Only the reactions change, so the rest of the message is left untouched.
  receiveReaction(scopeId, messageId, reactions) {
    set((state) =>
      state.scopeId !== scopeId
        ? state
        : {
            messages: state.messages.map((m) => (m._id === messageId ? { ...m, reactions } : m)),
          },
    )
  },

  reset() {
    set({
      scopeId: null,
      basePath: null,
      messages: [],
      hasMore: false,
      isLoading: false,
      isLoadingOlder: false,
      error: '',
    })
  },
}))