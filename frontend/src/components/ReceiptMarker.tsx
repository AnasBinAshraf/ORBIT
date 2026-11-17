import { useNow } from '../hooks/useNow'
import { formatRelative } from '../utils/relativeTime'
import styles from '../styles/components/ReceiptMarker.module.css'

interface ReceiptMarkerProps {
  sentAt: string
  seenAt: string | null
}

const REFRESH_MS = 30000

export default function ReceiptMarker({ sentAt, seenAt }: ReceiptMarkerProps) {
  const now = useNow(REFRESH_MS)

  if (seenAt) {
    return (
      <p className={`${styles.marker} ${styles.seen}`} aria-live="polite">
        Seen {formatRelative(seenAt, now)}
      </p>
    )
  }

  return (
    <p className={styles.marker} aria-live="polite">
      Sent {formatRelative(sentAt, now)}
    </p>
  )
}