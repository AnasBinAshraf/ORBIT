import { create } from 'zustand'
import type { BeforeInstallPromptEvent } from '../types/pwa'

interface InstallState {
  deferredPrompt: BeforeInstallPromptEvent | null
  setDeferredPrompt: (event: BeforeInstallPromptEvent | null) => void
}

export const useInstallStore = create<InstallState>((set) => ({
  deferredPrompt: null,
  setDeferredPrompt: (deferredPrompt) => set({ deferredPrompt }),
}))