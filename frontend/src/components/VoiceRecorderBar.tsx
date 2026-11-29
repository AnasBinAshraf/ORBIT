import { MAX_VOICE_SECONDS, formatDuration } from '../utils/voice'
import styles from '../styles/components/VoiceRecorderBar.module.css'

interface VoiceRecorderBarProps {
  seconds: number
  levels: number[]
  onCancel: () => void
  onSend: () => void
}

const MIN_BAR = 0.08

export default function VoiceRecorderBar({
  seconds,
  levels,
  onCancel,
  onSend,
}: VoiceRecorderBarProps) {
  return (
    <div className={styles.bar} role="group" aria-label="Voice recording">
      <button
        type="button"
        className={styles.cancel}
        onClick={onCancel}
        aria-label="Cancel recording"
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>

      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.timer} role="timer">
        {formatDuration(seconds)}
        <span className={styles.limit}> / {formatDuration(MAX_VOICE_SECONDS)}</span>
      </span>

      <div className={styles.wave} aria-hidden="true">
        {levels.map((level, index) => (
          <span
            key={index}
            className={styles.tick}
            style={{ height: `${Math.max(MIN_BAR, level) * 100}%` }}
          />
        ))}
      </div>

      <button type="button" className={styles.send} onClick={onSend} aria-label="Send voice message">
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </button>
    </div>
  )
}