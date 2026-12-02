import { useId, useState } from 'react'
import Button from './Button'
import { useAuthStore } from '../store/auth.store'
import { usePushNotifications } from '../hooks/usePushNotifications'
import { dismissPrompt, isPromptDismissed } from '../utils/pushPreference'
import { isInstalledApp } from '../utils/pwa'
import styles from '../styles/components/PushPromptCard.module.css'

export default function PushPromptCard() {
  const user = useAuthStore((s) => s.user)
  const isCheckingAuth = useAuthStore((s) => s.isCheckingAuth)
  const { status, busy, error, enable } = usePushNotifications()
  const [dismissed, setDismissed] = useState(isPromptDismissed)
  const titleId = useId()

  if (!user || isCheckingAuth || dismissed || status !== 'ask' || !isInstalledApp()) return null

  function notNow() {
    dismissPrompt()
    setDismissed(true)
  }

  return (
    <aside className={styles.card} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Turn on notifications?
      </h2>
      <p className={styles.message}>
        Get a heads-up for mentions, replies and direct messages, even when Orbit is closed. You
        can change this any time in Settings.
      </p>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={notNow} disabled={busy}>
          Not now
        </Button>
        <Button type="button" variant="primary" onClick={enable} disabled={busy}>
          Enable
        </Button>
      </div>
    </aside>
  )
}