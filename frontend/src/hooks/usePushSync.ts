import { useEffect } from 'react'
import { useAuthStore } from '../store/auth.store'
import { subscribeToPush } from '../services/push.service'
import { isPushDisabledFor } from '../utils/pushPreference'
import { isInstalledApp, isPushSupported } from '../utils/pwa'

export function usePushSync() {
  const userId = useAuthStore((s) => s.user?._id)
  const isCheckingAuth = useAuthStore((s) => s.isCheckingAuth)

  useEffect(() => {
    // Wait for checkAuth so we never subscribe under a stale, expired session.
    if (!userId || isCheckingAuth) return
    if (!isInstalledApp() || !isPushSupported()) return
    if (Notification.permission !== 'granted' || isPushDisabledFor(userId)) return

    subscribeToPush().catch(() => {})
  }, [userId, isCheckingAuth])
}