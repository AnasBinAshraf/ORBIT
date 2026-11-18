import { create } from 'zustand'

export interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  tone?: 'default' | 'danger'
}

interface ConfirmState {
  options: ConfirmOptions | null
  resolve: ((confirmed: boolean) => void) | null
  ask: (options: ConfirmOptions) => Promise<boolean>
  answer: (confirmed: boolean) => void
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  options: null,
  resolve: null,

  ask: (options) => {
    get().resolve?.(false)

    return new Promise<boolean>((resolve) => {
      set({ options, resolve })
    })
  },

  answer: (confirmed) => {
    get().resolve?.(confirmed)
    set({ options: null, resolve: null })
  },
}))

export function confirmAction(options: ConfirmOptions) {
  return useConfirmStore.getState().ask(options)
}