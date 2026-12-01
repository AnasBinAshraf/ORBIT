import { create } from 'zustand'
import * as messageService from '../services/message.service'
import * as pollService from '../services/poll.service'
import * as scheduleService from '../services/schedule.service'
import { getApiError } from '../utils/getApiError'
import { useAuthStore } from './auth.store'
import type {
  BulkDeleteResult,
  CreatePollPayload,
  CreateSchedulePayload,
  Message,
  MessageScope,
  PendingMessage,
  Poll,
  Reaction,
  Schedule,
} from '../types/message'

interface MessageState {
  scopeId: string | null
  basePath: string | null
  messages: Message[]
  pending: PendingMessage[]
  // Older messages exist above the first loaded one.
  hasMore: boolean
  // Newer messages exist below the last loaded one (we jumped into the middle of history).
  hasNewer: boolean
  // The message a search result pointed at; shown highlighted until it is cleared.
  focusId: string | null
  isLoading: boolean
  isLoadingOlder: boolean
  isLoadingNewer: boolean
  error: string
  fetchMessages: (scope: MessageScope) => Promise<void>
  fetchAround: (scope: MessageScope, messageId: string) => Promise<void>
  jumpTo: (scope: MessageScope, messageId: string) => Promise<void>
  loadOlder: () => Promise<void>
  loadNewer: () => Promise<void>
  sendMessage: (scope: MessageScope, content: string, replyTo?: string) => Promise<void>
  retryPending: (localId: string) => Promise<void>
  dismissPending: (localId: string) => void
  cancelPending: (localId: string) => void
  sendAttachment: (
    scope: MessageScope,
    file: File,
    content: string,
    replyTo?: string,
  ) => Promise<void>
    sendVoiceNote: (
    scope: MessageScope,
    file: File,
    duration: number,
    waveform: number[],
    replyTo?: string,
  ) => Promise<void>
  editMessage: (scope: MessageScope, messageId: string, content: string) => Promise<void>
  deleteMessage: (scope: MessageScope, messageId: string) => Promise<void>
  bulkDelete: (scope: MessageScope, messageIds: string[]) => Promise<BulkDeleteResult>
  hideMessages: (scope: MessageScope, messageIds: string[]) => Promise<void>
  toggleReaction: (scope: MessageScope, messageId: string, emoji: string) => Promise<void>
  createPoll: (scope: MessageScope, payload: CreatePollPayload) => Promise<void>
  votePoll: (scope: MessageScope, messageId: string, optionIds: string[]) => Promise<void>
  closePoll: (scope: MessageScope, messageId: string) => Promise<void>
  receivePoll: (scopeId: string, messageId: string, poll: Poll, myVotes?: string[]) => void
  createSchedule: (scope: MessageScope, payload: CreateSchedulePayload) => Promise<void>
  saveAvailability: (scope: MessageScope, messageId: string, cells: number[]) => Promise<void>
  fixSchedule: (scope: MessageScope, messageId: string, start: string) => Promise<void>
  receiveSchedule: (
    scopeId: string,
    messageId: string,
    schedule: Schedule,
    myCells?: number[],
  ) => void
  receiveNew: (message: Message) => void
  receiveEdit: (message: Message) => void
  receiveDelete: (scopeId: string, messageId: string) => void
  receiveReaction: (scopeId: string, messageId: string, reactions: Reaction[]) => void
  clearFocus: () => void
  patchAuthor: (userId: string, patch: { displayName: string; avatar: string }) => void
  reset: () => void
}

const emptyList = {
  messages: [] as Message[],
  hasMore: false,
  hasNewer: false,
  focusId: null as string | null,
  isLoading: false,
  isLoadingOlder: false,
  isLoadingNewer: false,
  error: '',
}

let latestRequest = 0

// A message belongs to exactly one place: a channel or a conversation.
function getScopeId(message: Message) {
  return message.channel ?? message.conversation ?? null
}
const uploads = new Map<string, AbortController>()

function createPending(
  scope: MessageScope,
  content: string,
  replyTo?: string,
  file?: File,
  duration?: number,
  waveform?: number[],
): PendingMessage {
  return {
    localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    scopeId: scope.id,
    basePath: scope.basePath,
    content,
    replyTo,
    file,
    progress: 0,
    duration,
    waveform,
    status: 'sending',
    error: '',
    createdAt: new Date().toISOString(),
  }
}
export const useMessageStore = create<MessageState>()((set, get) => ({
  scopeId: null,
  basePath: null,
  ...emptyList,
  pending: [],
  async fetchMessages(scope) {
    const request = ++latestRequest
    set({ scopeId: scope.id, basePath: scope.basePath, ...emptyList, isLoading: true })

    try {
      const page = await messageService.getMessages(scope.basePath)
      if (request !== latestRequest) return
      set({ messages: [...page.messages].reverse(), hasMore: page.hasMore, isLoading: false })
    } catch (error) {
      if (request !== latestRequest) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  // Opens the history around one message (used when jumping to a search result).
  async fetchAround(scope, messageId) {
    const request = ++latestRequest
    set({ scopeId: scope.id, basePath: scope.basePath, ...emptyList, isLoading: true })

    try {
      const page = await messageService.getMessagesAround(scope.basePath, messageId)
      if (request !== latestRequest) return
      set({
        messages: [...page.messages].reverse(),
        hasMore: page.hasMore,
        hasNewer: page.hasNewer ?? false,
        focusId: messageId,
        isLoading: false,
      })
    } catch (error) {
      if (request !== latestRequest) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },
  async jumpTo(scope, messageId) {
    if (get().scopeId === scope.id && get().messages.some((m) => m._id === messageId)) {
      set({ focusId: messageId })
      return
    }

    await get().fetchAround(scope, messageId)
  },
  async loadOlder() {
    const { scopeId, basePath, messages, hasMore, isLoadingOlder } = get()
    if (!scopeId || !basePath || !hasMore || isLoadingOlder || messages.length === 0) return

    const request = latestRequest
    set({ isLoadingOlder: true, error: '' })

    try {
      const page = await messageService.getMessages(basePath, messages[0]._id)
      if (request !== latestRequest) return
      set((state) => ({
        messages: [...[...page.messages].reverse(), ...state.messages],
        hasMore: page.hasMore,
        isLoadingOlder: false,
      }))
    } catch (error) {
      if (request !== latestRequest) return
      set({ error: getApiError(error).message, isLoadingOlder: false })
    }
  },

  // The other direction: only used after jumping into the middle of history.
  async loadNewer() {
    const { scopeId, basePath, messages, hasNewer, isLoadingNewer } = get()
    const last = messages[messages.length - 1]
    if (!scopeId || !basePath || !hasNewer || isLoadingNewer || !last) return

    const request = latestRequest
    set({ isLoadingNewer: true, error: '' })

    try {
      const page = await messageService.getMessagesAfter(basePath, last._id)
      if (request !== latestRequest) return
      set((state) => {
        const known = new Set(state.messages.map((m) => m._id))
        const fresh = [...page.messages].reverse().filter((m) => !known.has(m._id))

        return {
          messages: [...state.messages, ...fresh],
          hasNewer: page.hasNewer ?? false,
          isLoadingNewer: false,
        }
      })
    } catch (error) {
      if (request !== latestRequest) return
      set({ error: getApiError(error).message, isLoadingNewer: false })
    }
  },

  async sendMessage(scope, content, replyTo) {
    const entry = createPending(scope, content, replyTo)

    set((state) => ({ pending: [...state.pending, entry] }))

    if (get().scopeId === scope.id && get().hasNewer) void get().fetchMessages(scope)

    await get().retryPending(entry.localId)
  },

  async sendAttachment(scope, file, content, replyTo) {
    const entry = createPending(scope, content, replyTo, file)

    set((state) => ({ pending: [...state.pending, entry] }))

    if (get().scopeId === scope.id && get().hasNewer) void get().fetchMessages(scope)

    await get().retryPending(entry.localId)
  },
    async sendVoiceNote(scope, file, duration, waveform, replyTo) {
    const entry = createPending(scope, '', replyTo, file, duration, waveform)

    set((state) => ({ pending: [...state.pending, entry] }))

    if (get().scopeId === scope.id && get().hasNewer) void get().fetchMessages(scope)

    await get().retryPending(entry.localId)
  },

  async retryPending(localId) {
    const entry = get().pending.find((p) => p.localId === localId)
    if (!entry) return

    const controller = new AbortController()
    uploads.set(localId, controller)

    set((state) => ({
      pending: state.pending.map((p) =>
        p.localId === localId ? { ...p, status: 'sending' as const, error: '', progress: 0 } : p,
      ),
    }))

    const uploadOptions = {
      signal: controller.signal,
      onProgress: (percent: number) =>
        set((state) =>
          state.pending.some((p) => p.localId === localId && p.progress !== percent)
            ? {
                pending: state.pending.map((p) =>
                  p.localId === localId ? { ...p, progress: percent } : p,
                ),
              }
            : state,
        ),
    }

    try {
      let message: Message

      if (entry.file && entry.duration !== undefined) {
        message = await messageService.sendVoiceNote(
          entry.basePath,
          entry.file,
          entry.duration,
          entry.waveform,
          entry.replyTo,
          uploadOptions,
        )
      } else if (entry.file) {
        message = await messageService.sendAttachment(
          entry.basePath,
          entry.file,
          entry.content,
          entry.replyTo,
          uploadOptions,
        )
      } else {
        message = await messageService.sendMessage(entry.basePath, entry.content, entry.replyTo)
      }

      set((state) => {
        const append =
          state.scopeId === entry.scopeId &&
          !state.hasNewer &&
          !state.messages.some((m) => m._id === message._id)

        return {
          pending: state.pending.filter((p) => p.localId !== localId),
          messages: append ? [...state.messages, message] : state.messages,
        }
      })

      if (get().scopeId === entry.scopeId && get().hasNewer) {
        await get().fetchMessages({ id: entry.scopeId, basePath: entry.basePath })
      }
    } catch (error) {
      if (controller.signal.aborted) {
        set((state) => ({ pending: state.pending.filter((p) => p.localId !== localId) }))
        return
      }

      const reason = getApiError(error).message

      set((state) => ({
        pending: state.pending.map((p) =>
          p.localId === localId ? { ...p, status: 'failed' as const, error: reason } : p,
        ),
      }))
    } finally {
      uploads.delete(localId)
    }
  },
  dismissPending(localId) {
    set((state) => ({ pending: state.pending.filter((p) => p.localId !== localId) }))
  },

  cancelPending(localId) {
    uploads.get(localId)?.abort()
  },
  async editMessage(scope, messageId, content) {
    const updated = await messageService.editMessage(scope.basePath, messageId, content)

    if (get().scopeId !== scope.id) return
    set((state) => ({
      messages: state.messages.map((m) => (m._id === messageId ? updated : m)),
    }))
  },

    async deleteMessage(scope, messageId) {
    const tombstone = await messageService.deleteMessage(scope.basePath, messageId)

    if (get().scopeId !== scope.id) return
    set((state) => ({
      messages: tombstone
        ? state.messages.map((m) => (m._id === messageId ? tombstone : m))
        : state.messages.filter((m) => m._id !== messageId),
    }))
  },

    async bulkDelete(scope, messageIds) {
    const result = await messageService.bulkDeleteMessages(scope.basePath, messageIds)

    if (get().scopeId === scope.id) {
      const tombstones = new Map(result.deleted.map((m) => [m._id, m]))
      const removed = new Set(result.removed)

      set((state) => ({
        messages: state.messages
          .filter((m) => !removed.has(m._id))
          .map((m) => tombstones.get(m._id) ?? m),
      }))
    }

    return result
  },

  async hideMessages(scope, messageIds) {
    await messageService.hideMessages(scope.basePath, messageIds)

    if (get().scopeId !== scope.id) return

    const hidden = new Set(messageIds)

    set((state) => ({ messages: state.messages.filter((m) => !hidden.has(m._id)) }))
  },

  async toggleReaction(scope, messageId, emoji) {
    const updated = await messageService.toggleReaction(scope.basePath, messageId, emoji)

    get().receiveReaction(scope.id, messageId, updated.reactions)
  },

    async createPoll(scope, payload) {
    const message = await pollService.createPoll(scope.basePath, payload)

    if (get().scopeId !== scope.id) return

    if (get().hasNewer) {
      await get().fetchMessages(scope)
      return
    }

    set((state) =>
      state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  async votePoll(scope, messageId, optionIds) {
    const poll = await pollService.votePoll(scope.basePath, messageId, optionIds)

    get().receivePoll(scope.id, messageId, poll, poll.myVotes)
  },

  async closePoll(scope, messageId) {
    const poll = await pollService.closePoll(scope.basePath, messageId)

    get().receivePoll(scope.id, messageId, poll, poll.myVotes)
  },

  receivePoll(scopeId, messageId, poll, myVotes) {
    set((state) =>
      state.scopeId !== scopeId
        ? state
        : {
            messages: state.messages.map((m) =>
              m._id === messageId
                ? { ...m, poll: { ...poll, myVotes: myVotes ?? m.poll?.myVotes ?? [] } }
                : m,
            ),
          },
    )
  },

    async createSchedule(scope, payload) {
    const message = await scheduleService.createSchedule(scope.basePath, payload)

    if (get().scopeId !== scope.id) return

    if (get().hasNewer) {
      await get().fetchMessages(scope)
      return
    }

    set((state) =>
      state.messages.some((m) => m._id === message._id)
        ? state
        : { messages: [...state.messages, message] },
    )
  },

  async saveAvailability(scope, messageId, cells) {
    const schedule = await scheduleService.saveAvailability(scope.basePath, messageId, cells)

    get().receiveSchedule(scope.id, messageId, schedule, schedule.myCells)
  },

  async fixSchedule(scope, messageId, start) {
    const schedule = await scheduleService.fixSchedule(scope.basePath, messageId, start)

    get().receiveSchedule(scope.id, messageId, schedule, schedule.myCells)
  },

  receiveSchedule(scopeId, messageId, schedule, myCells) {
    set((state) =>
      state.scopeId !== scopeId
        ? state
        : {
            messages: state.messages.map((m) =>
              m._id === messageId
                ? {
                    ...m,
                    schedule: { ...schedule, myCells: myCells ?? m.schedule?.myCells ?? [] },
                  }
                : m,
            ),
          },
    )
  },

  receiveNew(message) {
    const target = getScopeId(message)
    const currentUserId = useAuthStore.getState().user?._id

    set((state) => {
      const matches = (p: PendingMessage) =>
        p.scopeId === target &&
        p.content === message.content &&
        p.replyTo === message.replyTo?._id &&
        Boolean(p.file) === (message.attachments.length > 0)
      const isMine = message.author?._id === currentUserId
      const index = isMine ? state.pending.findIndex(matches) : -1
      const visible =
        Boolean(target) &&
        state.scopeId === target &&
        !state.hasNewer &&
        !state.messages.some((m) => m._id === message._id)

      if (index === -1 && !visible) return state

      return {
        pending: index === -1 ? state.pending : state.pending.filter((_, i) => i !== index),
        messages: visible ? [...state.messages, message] : state.messages,
      }
    })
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

  receiveReaction(scopeId, messageId, reactions) {
    set((state) =>
      state.scopeId !== scopeId
        ? state
        : {
            messages: state.messages.map((m) => (m._id === messageId ? { ...m, reactions } : m)),
          },
    )
  },

  clearFocus() {
    set({ focusId: null })
  },

    patchAuthor(userId, patch) {
    set((state) => ({
      messages: state.messages.map((m) => {
        const author = m.author

        return author && author._id === userId ? { ...m, author: { ...author, ...patch } } : m
      }),
    }))
  },

  reset() {
    latestRequest++
    uploads.forEach((controller) => controller.abort())
    set({ scopeId: null, basePath: null, ...emptyList, pending: [] })
  },
}))