import { useAuthStore } from '../store/auth.store'
import { useMessageStore } from '../store/message.store'
import type { PendingMessage } from '../types/message'
import Avatar from './Avatar'
import messageStyles from '../styles/components/MessageItem.module.css'
import styles from '../styles/components/PendingMessageItem.module.css'

interface PendingMessageItemProps {
  entry: PendingMessage
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function PendingMessageItem({ entry }: PendingMessageItemProps) {
  const user = useAuthStore((s) => s.user)
  const retry = useMessageStore((s) => s.retryPending)
  const dismiss = useMessageStore((s) => s.dismissPending)

  const name = user?.displayName || user?.username || 'You'
  const failed = entry.status === 'failed'

  return (
    <li
      className={failed ? messageStyles.message : `${messageStyles.message} ${styles.sending}`}
      data-pending-id={entry.localId}
    >
      <Avatar name={name} src={user?.avatar} size="md" />

      <div className={messageStyles.body}>
        <div className={messageStyles.meta}>
          <span className={messageStyles.author}>{name}</span>
          <time className={messageStyles.time} dateTime={entry.createdAt}>
            {formatTime(entry.createdAt)}
          </time>
        </div>

        <p className={messageStyles.content}>{entry.content}</p>

        {failed ? (
          <p className={`${styles.status} ${styles.failed}`} role="alert" title={entry.error}>
            <span>Not sent</span>
            <span aria-hidden="true">·</span>
            <button type="button" className={styles.action} onClick={() => retry(entry.localId)}>
              Retry
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className={styles.action} onClick={() => dismiss(entry.localId)}>
              Dismiss
            </button>
          </p>
        ) : (
          <p className={styles.status}>Sending…</p>
        )}
      </div>
    </li>
  )
}