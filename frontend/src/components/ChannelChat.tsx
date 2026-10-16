import { useEffect, useMemo } from 'react'
import { useChannelRealtime } from '../hooks/useChannelRealtime'
import { useTypingEmitter } from '../hooks/useTypingEmitter'
import { channelScope } from '../services/message.service'
import { useCommunityStore } from '../store/community.store'
import { useMessageStore } from '../store/message.store'
import MessageComposer from './MessageComposer'
import MessageList from './MessageList'
import TypingIndicator from './TypingIndicator'
import { useChannelRead } from '../hooks/useChannelRead'
import styles from '../styles/components/ChannelChat.module.css'

interface ChannelChatProps {
  communityId: string
  channelId: string
  channelName: string
}

export default function ChannelChat({ communityId, channelId, channelName }: ChannelChatProps) {
  const fetchMessages = useMessageStore((s) => s.fetchMessages)
  const role = useCommunityStore((s) => s.communities.find((c) => c._id === communityId)?.role)

  const scope = useMemo(() => channelScope(communityId, channelId), [communityId, channelId])
  const typing = useTypingEmitter('channel', channelId)
  const isStaff = role === 'owner' || role === 'admin'

  useEffect(() => {
    fetchMessages(scope)
  }, [scope, fetchMessages])

  useChannelRealtime(communityId, channelId)

  useChannelRead(communityId, channelId)

  return (
    <section className={styles.chat}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.hash}>#</span>
          {channelName}
        </h2>
      </header>

      <MessageList
        scope={scope}
        isStaff={isStaff}
        emptyText={`No messages yet. Start the conversation in #${channelName}.`}
      />
      <TypingIndicator scopeId={channelId} />
      <MessageComposer
        scope={scope}
        placeholder={`Message #${channelName}`}
        communityId={communityId}
        typing={typing}
      />
    </section>
  )
}