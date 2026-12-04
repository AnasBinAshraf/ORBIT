import { useVoiceStore } from '../store/voice.store'
import styles from '../styles/components/VoiceControls.module.css'
import VideoStage from './VideoStage'

export default function VoiceControls() {
  const status = useVoiceStore((s) => s.status)
  const error = useVoiceStore((s) => s.error)
  const setError = useVoiceStore((s) => s.setError)

  return (
    <>
      {/* One window for the whole call: voice and video. */}
      {status !== 'idle' && <VideoStage />}

      {error && (
        <div className={styles.toast}>
          <p className={styles.error} role="alert">
            {error}
            <button type="button" className={styles.dismiss} onClick={() => setError('')}>
              Dismiss
            </button>
          </p>
        </div>
      )}
    </>
  )
}