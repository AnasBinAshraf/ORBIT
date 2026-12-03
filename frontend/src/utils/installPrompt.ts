import { useInstallStore } from '../store/install.store'
import type { BeforeInstallPromptEvent } from '../types/pwa'

export function initInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Stop the browser's own mini-infobar; we show our button instead.
    event.preventDefault()
    useInstallStore.getState().setDeferredPrompt(event as BeforeInstallPromptEvent)
  })

  window.addEventListener('appinstalled', () => {
    // The saved prompt is spent once the app is installed.
    useInstallStore.getState().setDeferredPrompt(null)
  })
}