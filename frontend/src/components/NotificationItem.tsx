import { describeNotification } from '../utils/notificationContent'
import { timeAgo } from '../utils/timeAgo'
import type { AppNotification } from '../types/notification'
import styles from '../styles/components/NotificationItem.module.css'

interface NotificationItemProps {
  notification: AppNotification
  onSelect: (notification: AppNotification) => void
}

export default function NotificationItem({ notification, onSelect }: NotificationItemProps) {
  const { text, context, detail } = describeNotification(notification)
  const actorName = notification.actor?.displayName ?? 'Someone'

  return (
    <button type="button" className={styles.item} onClick={() => onSelect(notification)}>
      <span
        className={notification.readAt ? styles.dotRead : styles.dot}
        aria-hidden="true"
      />
      <span className={styles.body}>
        <span className={styles.text}>
          <strong>{actorName}</strong> {text}
        </span>
        {detail && <span className={styles.detail}>{detail}</span>}
        <span className={styles.meta}>
          {context} · {timeAgo(notification.createdAt)}
          {notification.handledAt && <span className={styles.tag}>Handled</span>}
        </span>
      </span>
    </button>
  )
}