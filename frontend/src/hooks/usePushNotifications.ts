import { useCallback, useEffect, useState } from 'react'
import { useAuthStore } from '../store/auth.store'
import {
  PushUnavailableError,
  getCurrentSubscription,
  subscribeToPush,
  unsubscribeFromPush,
} from '../services/push.service'
import { isPushDisabledFor, setPushDisabledFor } from '../utils/pushPreference'
import { isPushSupported } from '../utils/pwa'
import { getApiError } from '../utils/getApiError'

export type PushStatus = 'checking' | 'unsupported' | 'blocked' | 'ask' | 'off' | 'on'

async function readStatus(userId: string | undefined): Promise<PushStatus> {
  if (!isPushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission === 'default') return 'ask'

  const subscription = await getCurrentSubscription().catch(() => null)
  const optedOut = userId ? isPushDisabledFor(userId) : false

  return subscription && !optedOut ? 'on' : 'off'
}
function messageFor(error: unknown): string {
  return error instanceof PushUnavailableError ? error.message : getApiError(error).message
}
export function usePushNotifications() {
  const userId = useAuthStore((s) => s.user?._id)
  const [status, setStatus] = useState<PushStatus>('checking')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    readStatus(userId).then((next) => {
      if (!cancelled) setStatus(next)
    })

    return () => {
      cancelled = true
    }
  }, [userId])

  const enable = useCallback(async () => {
    if (!userId || busy) return

    setBusy(true)
    setError('')

    try {
      const permission = await Notification.requestPermission()

      if (permission !== 'granted') {
        // Closing the browser prompt leaves it on "default", so we can still ask later.
        setStatus(permission === 'denied' ? 'blocked' : 'ask')
        return
      }

      await subscribeToPush()
      setPushDisabledFor(userId, false)
      setStatus('on')
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }, [userId, busy])

  const disable = useCallback(async () => {
    if (!userId || busy) return

    setBusy(true)
    setError('')

    try {
      setPushDisabledFor(userId, true)
      await unsubscribeFromPush()
      setStatus('off')
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }, [userId, busy])

  return { status, busy, error, enable, disable }
}