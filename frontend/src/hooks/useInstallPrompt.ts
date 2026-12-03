import { useInstallStore } from '../store/install.store'
import { isInstalledApp } from '../utils/pwa'

function detectIOS() {
  const ua = navigator.userAgent
  const isIPhoneOrIPod = /iPhone|iPod/.test(ua)
  // Newer iPads report themselves as Macs, so check for a touch screen too.
  const isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return isIPhoneOrIPod || isIPad
}

export function useInstallPrompt() {
  const deferredPrompt = useInstallStore((s) => s.deferredPrompt)
  const setDeferredPrompt = useInstallStore((s) => s.setDeferredPrompt)

  async function install() {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    // A saved prompt can only be used once, so drop it either way.
    setDeferredPrompt(null)
  }

  return {
    // Always visible in a browser tab, hidden only inside the installed app window.
    canShow: !isInstalledApp(),
    hasNativePrompt: deferredPrompt !== null,
    isIOS: detectIOS(),
    install,
  }
}