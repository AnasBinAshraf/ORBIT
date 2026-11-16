import { create } from 'zustand'

interface SelectionState {
  isSelecting: boolean
  selectedIds: string[]
  anchorId: string | null
  start: (messageId: string) => void
  toggle: (messageId: string) => void
  selectRange: (orderedIds: string[], messageId: string) => void
  selectAll: (ids: string[]) => void
  drop: (ids: string[]) => void
  clear: () => void
}

const idle = {
  isSelecting: false,
  selectedIds: [] as string[],
  anchorId: null as string | null,
}

export const useSelectionStore = create<SelectionState>()((set, get) => ({
  ...idle,

  start(messageId) {
    set({ isSelecting: true, selectedIds: [messageId], anchorId: messageId })
  },

  toggle(messageId) {
    const { selectedIds } = get()
    const next = selectedIds.includes(messageId)
      ? selectedIds.filter((id) => id !== messageId)
      : [...selectedIds, messageId]

    set(next.length === 0 ? idle : { selectedIds: next, anchorId: messageId })
  },

  selectRange(orderedIds, messageId) {
    const { anchorId, selectedIds } = get()
    const from = orderedIds.indexOf(anchorId ?? messageId)
    const to = orderedIds.indexOf(messageId)

    if (from === -1 || to === -1) return

    const range = orderedIds.slice(Math.min(from, to), Math.max(from, to) + 1)

    set({ selectedIds: [...new Set([...selectedIds, ...range])] })
  },

  selectAll(ids) {
    set({ selectedIds: ids })
  },

  drop(ids) {
    const gone = new Set(ids)
    const next = get().selectedIds.filter((id) => !gone.has(id))

    set(next.length === 0 ? idle : { selectedIds: next })
  },

  clear() {
    set(idle)
  },
}))