import { formatUnread } from '../utils/unread'
import styles from '../styles/components/UnreadBadge.module.css'

interface UnreadBadgeProps {
  count?: number
}

export default function UnreadBadge({ count = 0 }: UnreadBadgeProps) {
  if (count <= 0) return null

  const label = formatUnread(count)

  return (
    <span className={styles.badge} aria-label={`${label} unread messages`}>
      {label}
    </span>
  )
}