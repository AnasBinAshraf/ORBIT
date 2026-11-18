import { useEffect, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useAuthStore } from '../store/auth.store'
import { useMessageStore } from '../store/message.store'
import { useSelectionStore } from '../store/selection.store'
import { useReplyStore } from '../store/reply.store'
import { canDeleteMessage } from '../utils/messageAccess'
import { isGrouped } from '../utils/messageGrouping'
import type { MessageScope } from '../types/message'
import Button from './Button'
import MessageItem from './MessageItem'
import PendingMessageItem from './PendingMessageItem'
import SeenBy from './SeenBy'
import styles from '../styles/components/MessageList.module.css'

// How long the jumped-to message stays highlighted (matches its CSS animation).
const HIGHLIGHT_MS = 2500

interface MessageListProps {
  scope: MessageScope
  isStaff: boolean
  emptyText: string
  communityId?: string
  canManagePolls?: boolean
  footer?: ReactNode
}

export default function MessageList({
  scope,
  isStaff,
  emptyText,
  communityId,
  canManagePolls = false,
  footer,
}: MessageListProps) {
  const currentUserId = useAuthStore((s) => s.user?._id)

  const messages = useMessageStore((s) => s.messages)
  const storeScopeId = useMessageStore((s) => s.scopeId)
  const hasMore = useMessageStore((s) => s.hasMore)
  const hasNewer = useMessageStore((s) => s.hasNewer)
  const focusId = useMessageStore((s) => s.focusId)
  const isLoading = useMessageStore((s) => s.isLoading)
  const isLoadingOlder = useMessageStore((s) => s.isLoadingOlder)
  const isLoadingNewer = useMessageStore((s) => s.isLoadingNewer)
  const error = useMessageStore((s) => s.error)
  const fetchMessages = useMessageStore((s) => s.fetchMessages)
  const loadOlder = useMessageStore((s) => s.loadOlder)
  const loadNewer = useMessageStore((s) => s.loadNewer)
  const clearFocus = useMessageStore((s) => s.clearFocus)

  const isSelecting = useSelectionStore((s) => s.isSelecting)
  const selectedIds = useSelectionStore((s) => s.selectedIds)
  const startSelection = useSelectionStore((s) => s.start)
  const toggleSelection = useSelectionStore((s) => s.toggle)
  const selectRange = useSelectionStore((s) => s.selectRange)
  const clearSelection = useSelectionStore((s) => s.clear)
  const startReply = useReplyStore((s) => s.start)
  const clearReply = useReplyStore((s) => s.clear)
  const jumpTo = useMessageStore((s) => s.jumpTo)
  const listRef = useRef<HTMLDivElement>(null)
  const heightBeforeOlder = useRef<number | null>(null)
  // True while newer messages are being added below the reader.
  const wasLoadingNewer = useRef(false)

  const newestId = messages[messages.length - 1]?._id
  const oldestId = messages[0]?._id
  const showLoading = isLoading || storeScopeId !== scope.id
  const selectedSet = new Set(selectedIds)
  const messageIds = messages.map((m) => m._id)
  const pending = useMessageStore((s) => s.pending)
  const scopePending = pending.filter((p) => p.scopeId === scope.id)
  const pendingCount = scopePending.length
  const seenTargetId =
    communityId && !hasNewer
      ? ([...messages].reverse().find((m) => m.author?._id === currentUserId && !m.deleted)?._id ??
        null)
      : null
  useEffect(() => {
    clearSelection()
    return clearSelection
  }, [scope.id, clearSelection])

  useEffect(() => clearReply, [scope.id, clearReply])

  // New newest message (first load, or someone sent one): jump to the bottom.
  // Not while reading history: around a search result, or after loading newer messages.
  useLayoutEffect(() => {
    const el = listRef.current
    const { focusId: focused, hasNewer: inHistory } = useMessageStore.getState()

    if (!el || focused || inHistory || wasLoadingNewer.current) return
    el.scrollTop = el.scrollHeight
  }, [newestId, pendingCount])

  // A search result was opened: put that message in the middle of the list.
  useLayoutEffect(() => {
    const list = listRef.current
    const target = focusId
      ? list?.querySelector<HTMLElement>(`[data-message-id="${focusId}"]`)
      : null

    if (!list || !target) return

    const offset = target.getBoundingClientRect().top - list.getBoundingClientRect().top
    list.scrollTop += offset - (list.clientHeight - target.offsetHeight) / 2
  }, [focusId])

  // The highlight fades by itself; afterwards the list goes back to normal behaviour.
  useEffect(() => {
    if (!focusId) return

    const timer = window.setTimeout(clearFocus, HIGHLIGHT_MS)
    return () => window.clearTimeout(timer)
  }, [focusId, clearFocus])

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

  // Read by the bottom-scroll effect above, one commit after loading newer starts.
  useEffect(() => {
    wasLoadingNewer.current = isLoadingNewer
  }, [isLoadingNewer])

  function handleLoadOlder() {
    heightBeforeOlder.current = listRef.current?.scrollHeight ?? null
    loadOlder()
  }

  function handleRetry() {
    if (messages.length === 0) fetchMessages(scope)
    else loadOlder()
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

      {!showLoading && !error && messages.length === 0 && pendingCount === 0 && (
        <p className={styles.status}>{emptyText}</p>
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
          {messages.map((message, index) => {
            const isAuthor = message.author?._id === currentUserId

            return (
              <MessageItem
                key={message._id}
                message={message}
                scope={scope}
                canEdit={isAuthor}
                canDelete={canDeleteMessage(message, { currentUserId, isStaff, canManagePolls })}
                canManagePoll={canManagePolls}
                communityId={communityId}
                highlighted={message._id === focusId}
                grouped={isGrouped(messages[index - 1], message)}                
                selecting={isSelecting}
                selected={selectedSet.has(message._id)}
                onToggleSelect={(extendRange) =>
                  extendRange
                    ? selectRange(messageIds, message._id)
                    : toggleSelection(message._id)
                }
                onStartSelect={() => startSelection(message._id)}
                onReply={() => startReply(scope.id, message)}
                 onJumpToReply={(id) => jumpTo(scope, id)}
                footer={
                  communityId && message._id === seenTargetId ? (
                    <SeenBy
                      communityId={communityId}
                      channelId={scope.id}
                      messageId={message._id}
                    />
                  ) : null
                }
              />
            )
          })}
          {!hasNewer &&
            scopePending.map((entry) => <PendingMessageItem key={entry.localId} entry={entry} />)}
        </ul>
      )}
      {!showLoading && footer}
      {!showLoading && hasNewer && (
        <div className={styles.olderWrapper}>
          <Button type="button" variant="ghost" onClick={loadNewer} loading={isLoadingNewer}>
            Load newer messages
          </Button>
        </div>
      )}
    </div>
  )
}