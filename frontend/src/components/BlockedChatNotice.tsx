import BlockToggle from './BlockToggle'
import styles from '../styles/components/BlockedChatNotice.module.css'

interface BlockedChatNoticeProps {
  userId: string
  name: string
}

export default function BlockedChatNotice({ userId, name }: BlockedChatNoticeProps) {
  return (
    <div className={styles.notice}>
      <p className={styles.text}>You blocked {name}. Unblock to send messages.</p>
      <BlockToggle userId={userId} isBlocked />
    </div>
  )
}