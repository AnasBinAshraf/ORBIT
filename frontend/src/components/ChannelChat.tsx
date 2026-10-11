import { useEffect } from 'react'
import { useChannelRealtime } from '../hooks/useChannelRealtime'
import { useMessageStore } from '../store/message.store'
import MessageComposer from './MessageComposer'
import MessageList from './MessageList'
import TypingIndicator from './TypingIndicator'
import styles from '../styles/components/ChannelChat.module.css'

interface ChannelChatProps {
  communityId: string
  channelId: string
  channelName: string
}

export default function ChannelChat({ communityId, channelId, channelName }: ChannelChatProps) {
  const fetchMessages = useMessageStore((s) => s.fetchMessages)

  useEffect(() => {
    fetchMessages(communityId, channelId)
  }, [communityId, channelId, fetchMessages])

  useChannelRealtime(communityId, channelId)

  return (
    <section className={styles.chat}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.hash}>#</span>
          {channelName}
        </h2>
      </header>

      <MessageList communityId={communityId} channelId={channelId} channelName={channelName} />
      <TypingIndicator channelId={channelId} />
      <MessageComposer communityId={communityId} channelId={channelId} channelName={channelName} />
    </section>
  )
}