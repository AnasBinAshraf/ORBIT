import { useEffect, useLayoutEffect, useRef } from 'react'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import { useMessageStore } from '../store/message.store'
import Button from './Button'
import MessageItem from './MessageItem'
import styles from '../styles/components/MessageList.module.css'

interface MessageListProps {
  communityId: string
  channelId: string
  channelName: string
}

export default function MessageList({ communityId, channelId, channelName }: MessageListProps) {
  const currentUserId = useAuthStore((s) => s.user?._id)
  const role = useCommunityStore((s) => s.communities.find((c) => c._id === communityId)?.role)

  const messages = useMessageStore((s) => s.messages)
  const storeChannelId = useMessageStore((s) => s.channelId)
  const hasMore = useMessageStore((s) => s.hasMore)
  const isLoading = useMessageStore((s) => s.isLoading)
  const isLoadingOlder = useMessageStore((s) => s.isLoadingOlder)
  const error = useMessageStore((s) => s.error)
  const fetchMessages = useMessageStore((s) => s.fetchMessages)
  const loadOlder = useMessageStore((s) => s.loadOlder)

  const listRef = useRef<HTMLDivElement>(null)
  const heightBeforeOlder = useRef<number | null>(null)

  const newestId = messages[messages.length - 1]?._id
  const oldestId = messages[0]?._id
  const showLoading = isLoading || storeChannelId !== channelId
  const isStaff = role === 'owner' || role === 'admin'

  // New newest message (first load, or someone sent one): jump to the bottom.
  useLayoutEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [newestId])

  // Older messages were added on top: keep the reader where they were.
  useLayoutEffect(() => {
    const el = listRef.current
    if (el && heightBeforeOlder.current !== null) {
      el.scrollTop += el.scrollHeight - heightBeforeOlder.current
      heightBeforeOlder.current = null
    }
  }, [oldestId])

  // If loading older failed, don't leave a stale anchor behind.
  useEffect(() => {
    if (!isLoadingOlder) heightBeforeOlder.current = null
  }, [isLoadingOlder])

  function handleLoadOlder() {
    heightBeforeOlder.current = listRef.current?.scrollHeight ?? null
    loadOlder(communityId)
  }

  function handleRetry() {
    if (messages.length === 0) fetchMessages(communityId, channelId)
    else loadOlder(communityId)
  }

  return (
    <div className={styles.list} ref={listRef}>
      {showLoading && <p className={styles.status}>Loading messages...</p>}

      {!showLoading && error && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <Button type="button" variant="ghost" onClick={handleRetry}>
            Try again
          </Button>
        </div>
      )}

      {!showLoading && !error && messages.length === 0 && (
        <p className={styles.status}>No messages yet. Start the conversation in #{channelName}.</p>
      )}

      {!showLoading && hasMore && (
        <div className={styles.olderWrapper}>
          <Button type="button" variant="ghost" onClick={handleLoadOlder} loading={isLoadingOlder}>
            Load older messages
          </Button>
        </div>
      )}

      {!showLoading && (
        <ul className={styles.messages}>
          {messages.map((message) => {
            const isAuthor = message.author?._id === currentUserId

            return (
              <MessageItem
                key={message._id}
                message={message}
                communityId={communityId}
                channelId={channelId}
                canEdit={isAuthor}
                canDelete={isAuthor || isStaff}
              />
            )
          })}
        </ul>
      )}
    </div>
  )
}