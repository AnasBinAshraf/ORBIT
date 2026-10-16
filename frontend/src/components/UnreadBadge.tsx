import { formatUnread } from '../utils/unread'
import styles from '../styles/components/UnreadBadge.module.css'

interface UnreadBadgeProps {
  count?: number
  label?: string
}

export default function UnreadBadge({ count = 0, label = 'unread messages' }: UnreadBadgeProps) {
  if (count <= 0) return null

  const text = formatUnread(count)

  return (
    <span className={styles.badge} aria-label={`${text} ${label}`}>
      {text}
    </span>
  )
}