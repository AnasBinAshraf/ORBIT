import Avatar from './Avatar'
import RequestActions from './RequestActions'
import type { Conversation } from '../types/conversation'
import styles from '../styles/components/MessageRequests.module.css'

interface MessageRequestsProps {
  requests: Conversation[]
}

export default function MessageRequests({ requests }: MessageRequestsProps) {
  return (
    <section className={styles.section} aria-label="Message requests">
      <h2 className={styles.title}>
        Message requests <span className={styles.count}>{requests.length}</span>
      </h2>

      <ul className={styles.list}>
        {requests.map((request) => {
          const name = request.user?.displayName ?? 'Deleted user'

          return (
            <li key={request._id} className={styles.item}>
              <div className={styles.person}>
                <Avatar name={name} src={request.user?.avatar} size="md" />
                <div className={styles.text}>
                  <p className={styles.name}>{name}</p>
                  {request.user && <p className={styles.username}>@{request.user.username}</p>}
                </div>
              </div>
                <RequestActions conversationId={request._id} userId={request.user?.userId} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}