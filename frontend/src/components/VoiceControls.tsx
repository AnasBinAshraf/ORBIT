import { voiceClient } from '../services/voice.service'
import { useVoiceStore } from '../store/voice.store'
import styles from '../styles/components/VoiceControls.module.css'

export default function VoiceControls() {
  const status = useVoiceStore((s) => s.status)
  const channelName = useVoiceStore((s) => s.activeChannelName)
  const muted = useVoiceStore((s) => s.muted)
  const error = useVoiceStore((s) => s.error)
  const setError = useVoiceStore((s) => s.setError)

  if (status === 'idle' && !error) return null

  return (
    <div className={styles.bar} role="region" aria-label="Voice controls">
      {error && (
        <p className={styles.error} role="alert">
          {error}
          <button type="button" className={styles.dismiss} onClick={() => setError('')}>
            Dismiss
          </button>
        </p>
      )}

      {status !== 'idle' && (
        <>
          <p className={styles.status}>
            <span
              className={status === 'connected' ? styles.dotLive : styles.dotPending}
              aria-hidden="true"
            />
            {status === 'connecting'
              ? `Connecting to ${channelName}...`
              : `Voice connected · ${channelName}`}
          </p>

          <div className={styles.actions}>
            <button
              type="button"
              className={muted ? `${styles.button} ${styles.muted}` : styles.button}
              onClick={voiceClient.toggleMute}
              disabled={status !== 'connected'}
              aria-pressed={muted}
            >
              {muted ? 'Unmute' : 'Mute'}
            </button>
            <button type="button" className={styles.leave} onClick={voiceClient.leave}>
              Leave
            </button>
          </div>
        </>
      )}
    </div>
  )
}