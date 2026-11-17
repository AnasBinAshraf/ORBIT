import type { MessageReply } from '../types/message'
import styles from '../styles/components/ReplyPreview.module.css'

interface ReplyPreviewProps {
  reply: MessageReply
  onJump: (messageId: string) => void
}

export default function ReplyPreview({ reply, onJump }: ReplyPreviewProps) {
  if (reply.state === 'unavailable') {
    return <p className={styles.gone}>Original message unavailable</p>
  }

  if (reply.state === 'deleted') {
    return <p className={styles.gone}>Original message was deleted</p>
  }

  return (
    <button type="button" className={styles.quote} onClick={() => onJump(reply._id)}>
      <span className={styles.name}>{reply.authorName}</span>
      <span className={styles.snippet}>{reply.snippet}</span>
    </button>
  )
}