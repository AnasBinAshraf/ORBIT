import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useConversationRealtime } from '../hooks/useConversationRealtime'
import { useTypingEmitter } from '../hooks/useTypingEmitter'
import { conversationScope } from '../services/message.service'
import { useConversationStore } from '../store/conversation.store'
import { useMessageStore } from '../store/message.store'
import BlockedChatNotice from './BlockedChatNotice'
import BlockToggle from './BlockToggle'
import Button from './Button'
import MessageComposer from './MessageComposer'
import MessageList from './MessageList'
import SelectionBar from './SelectionBar'
import TypingIndicator from './TypingIndicator'
import styles from '../styles/components/DirectMessageChat.module.css'
import { useDirectPresence } from '../hooks/useDirectPresence'
import { usePresenceStore } from '../store/presence.store'

interface DirectMessageChatProps {
  conversationId: string
}

export default function DirectMessageChat({ conversationId }: DirectMessageChatProps) {
  const fetchMessages = useMessageStore((s) => s.fetchMessages)
  const hasNewer = useMessageStore((s) => s.hasNewer)
  const conversation = useConversationStore((s) =>
    s.conversations.find((c) => c._id === conversationId),
  )

  const scope = useMemo(() => conversationScope(conversationId), [conversationId])
  const markRead = useConversationStore((s) => s.markRead)
  const unreadCount = conversation?.unreadCount ?? 0

  useEffect(() => {
    fetchMessages(scope)
  }, [scope, fetchMessages])

  // Anything that arrives while this chat is on screen counts as read.
  useEffect(() => {
    if (unreadCount > 0) markRead(conversationId)
  }, [conversationId, unreadCount, markRead])
  function jumpToLatest() {
    fetchMessages(scope)
  }
  useConversationRealtime(conversationId)
  const typing = useTypingEmitter('conversation', conversationId)
  useDirectPresence(conversationId)

  const otherUserId = conversation?.user?.userId
  const isBlocked = conversation?.blockedByMe ?? false
  const isOnline = usePresenceStore((s) => (otherUserId ? Boolean(s.online[otherUserId]) : false))
  // The conversation record may still be loading; the chat itself doesn't need it.
  const name = conversation ? (conversation.user?.displayName ?? 'Deleted user') : 'Conversation'

  return (
    <section className={styles.chat}>
      <header className={styles.header}>
        <Link to="/dashboard" className={styles.back}>
          ← Dashboard
        </Link>
        <h2 className={styles.title}>{name}</h2>
        {conversation?.user && (
          <>
            <span className={styles.presence}>
              <span
                className={isOnline ? `${styles.dot} ${styles.dotOnline}` : styles.dot}
                aria-hidden="true"
              />
              {isOnline ? 'Online' : 'Offline'}
            </span>
            <BlockToggle userId={conversation.user.userId} isBlocked={isBlocked} />
          </>
        )}
      </header>

      <MessageList
        scope={scope}
        isStaff={false}
        emptyText={`No messages yet. Say hi to ${name}.`}
      />
      {hasNewer && (
        <div className={styles.historyBar} role="status">
          <span>You are viewing older messages.</span>
          <Button type="button" variant="ghost" onClick={jumpToLatest}>
            Jump to latest
          </Button>
        </div>
      )}
      <SelectionBar scope={scope} isStaff={false} />
      {isBlocked && otherUserId ? (
        <BlockedChatNotice userId={otherUserId} name={name} />
      ) : (
        <>
          <TypingIndicator scopeId={conversationId} />
          <MessageComposer scope={scope} placeholder="Type a message…" typing={typing} />
        </>
      )}
    </section>
  )
}