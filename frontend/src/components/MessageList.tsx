import { useEffect, useLayoutEffect, useRef } from 'react'
import { useMessageStore } from '../store/message.store'
import Button from './Button'
import type { Message } from '../types/message'
import styles from '../styles/components/MessageList.module.css'

interface MessageListProps {
  communityId: string
  channelId: string
  channelName: string
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function getAuthorName(message: Message) {
  return message.author ? message.author.displayName || message.author.username : 'Deleted user'
}

export default function MessageList({ communityId, channelId, channelName }: MessageListProps) {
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
          {messages.map((message) => (
            <li key={message._id} className={styles.message}>
              <span className={styles.avatar} aria-hidden="true">
                {getAuthorName(message).charAt(0).toUpperCase()}
              </span>

              <div className={styles.body}>
                <div className={styles.meta}>
                  <span className={styles.author}>{getAuthorName(message)}</span>
                  <time className={styles.time} dateTime={message.createdAt}>
                    {formatTime(message.createdAt)}
                  </time>
                  {message.editedAt && <span className={styles.edited}>(edited)</span>}
                </div>
                <p className={styles.content}>{message.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}