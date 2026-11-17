import { create } from 'zustand'
import { getReplySnippet } from '../utils/reply'
import type { Message } from '../types/message'

interface ReplyTarget {
  scopeId: string
  messageId: string
  authorName: string
  snippet: string
}

interface ReplyState {
  target: ReplyTarget | null
  start: (scopeId: string, message: Message) => void
  clear: () => void
}

export const useReplyStore = create<ReplyState>()((set) => ({
  target: null,

  start(scopeId, message) {
    const author = message.author

    set({
      target: {
        scopeId,
        messageId: message._id,
        authorName: author ? author.displayName || author.username : 'Deleted user',
        snippet: getReplySnippet(message),
      },
    })
  },

  clear() {
    set({ target: null })
  },
}))