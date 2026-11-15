import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import RequestActions from './RequestActions'
import type { Conversation } from '../types/conversation'
import styles from '../styles/components/MessageRequestNotice.module.css'

interface MessageRequestNoticeProps {
  conversation: Conversation
}

export default function MessageRequestNotice({ conversation }: MessageRequestNoticeProps) {
  const name = conversation.user?.displayName ?? 'Deleted user'

  return (
    <section className={styles.notice}>
      <Link to="/dashboard" className={styles.back}>
        ← Back to dashboard
      </Link>

      <div className={styles.card}>
        <Avatar name={name} src={conversation.user?.avatar} size="xl" />
        <h2 className={styles.title}>{name}</h2>
        {conversation.user && <p className={styles.username}>@{conversation.user.username}</p>}

        {conversation.requestedByMe ? (
          <p className={styles.text}>
            Your request is waiting for {name} to respond. You can start chatting as soon as they
            accept.
          </p>
        ) : (
          <>
            <p className={styles.text}>
              {name} wants to message you. They can't send you anything until you accept.
            </p>
            <RequestActions conversationId={conversation._id} userId={conversation.user?.userId} />
          </>
        )}
      </div>
    </section>
  )
}