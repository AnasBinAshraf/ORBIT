import { useAuthStore } from '../store/auth.store'
import { useMessageStore } from '../store/message.store'
import { formatFileSize } from '../utils/attachments'
import { formatDuration } from '../utils/voice'
import type { PendingMessage } from '../types/message'
import Avatar from './Avatar'
import attachmentStyles from '../styles/components/AttachmentList.module.css'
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
  const cancel = useMessageStore((s) => s.cancelPending)

  const name = user?.displayName || user?.username || 'You'
  const failed = entry.status === 'failed'
  const file = entry.file
  const progress = entry.progress ?? 0
  const isVoice = entry.duration !== undefined

  let badge = 'IMG'
  if (isVoice) badge = 'VOICE'
  else if (file?.type === 'application/pdf') badge = 'PDF'

  let label = 'Sending…'
  if (file) label = progress < 100 ? `Uploading ${progress}%` : 'Finishing up…'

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

        {entry.content && <p className={messageStyles.content}>{entry.content}</p>}

        {file && (
          <div className={attachmentStyles.list}>
            <div className={attachmentStyles.pdf}>
              <span className={attachmentStyles.pdfBadge}>
                {badge}
              </span>
              <span className={attachmentStyles.pdfName}>
                {isVoice ? `Voice message · ${formatDuration(entry.duration ?? 0)}` : file.name}
              </span>
              <span className={attachmentStyles.pdfSize}>{formatFileSize(file.size)}</span>
            </div>
          </div>
        )}

        {file && !failed && (
          <div
            className={styles.track}
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className={styles.bar} style={{ width: `${progress}%` }} />
          </div>
        )}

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
          <p className={styles.status}>
            <span>{label}</span>
            {file && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  className={styles.action}
                  onClick={() => cancel(entry.localId)}
                >
                  Cancel
                </button>
              </>
            )}
          </p>
        )}
      </div>
    </li>
  )
}