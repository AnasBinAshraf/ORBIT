import { useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent,ReactNode } from 'react'
import { useMessageStore } from '../store/message.store'
import { confirmAction } from '../store/confirm.store'
import { getApiError } from '../utils/getApiError'
import { useNow } from '../hooks/useNow'
import type { Message, MessageScope } from '../types/message'
import AttachmentList from './AttachmentList'
import Avatar from './Avatar'
import ReactionBar from './ReactionBar'
import MentionText from './MentionText'
import PollCard from './PollCard'
import ScheduleCard from './ScheduleCard'
import ReplyPreview from './ReplyPreview'
import styles from '../styles/components/MessageItem.module.css'

interface MessageItemProps {
  message: Message
  scope: MessageScope
  canEdit: boolean
  canDelete: boolean
  highlighted?: boolean
  grouped?: boolean
  canManagePoll?: boolean
  communityId?: string
  selecting?: boolean
  selected?: boolean
  onToggleSelect?: (extendRange: boolean) => void
  onStartSelect?: () => void
  onReply?: () => void
  onJumpToReply?: (messageId: string) => void
  footer?: ReactNode
}

const MAX_LENGTH = 2000
const LONG_PRESS_MS = 450

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function MessageItem({
  message,
  scope,
  canEdit,
  canDelete,
  highlighted = false,
  grouped = false,
  canManagePoll = false,
  communityId,
  selecting = false,
  selected = false,
  onToggleSelect,
  onStartSelect,
  onReply,
  onJumpToReply,
  footer,

}: MessageItemProps) {
  const editMessage = useMessageStore((s) => s.editMessage)
  const deleteMessage = useMessageStore((s) => s.deleteMessage)

  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(message.content)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  const authorName = message.author
    ? message.author.displayName || message.author.username
    : 'Deleted user'
  const isTooLong = draft.length > MAX_LENGTH
  const isPlain = !message.kind || message.kind === 'text'
  const mayEdit = canEdit && isPlain
  const now = useNow(mayEdit ? 15000 : null)
  const editable =
    mayEdit && (!message.editableUntil || now < new Date(message.editableUntil).getTime())

      const pressTimer = useRef<number | null>(null)
  const longPressed = useRef(false)

  function cancelPress() {
    if (pressTimer.current === null) return

    window.clearTimeout(pressTimer.current)
    pressTimer.current = null
  }

  function handlePointerDown(event: PointerEvent<HTMLLIElement>) {
    longPressed.current = false
    if (selecting || isEditing || event.pointerType !== 'touch' || !onStartSelect) return

    cancelPress()
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true
      pressTimer.current = null
      onStartSelect()
    }, LONG_PRESS_MS)
  }

  function handleRowClick(event: MouseEvent<HTMLLIElement>) {
    if (!selecting) return

    event.preventDefault()
    event.stopPropagation()

    if (longPressed.current) {
      longPressed.current = false
      return
    }

    onToggleSelect?.(event.shiftKey)
  }

  function startEdit() {
    setDraft(message.content)
    setError('')
    setIsEditing(true)
  }

  function cancelEdit() {
    setIsEditing(false)
    setError('')
  }

  async function saveEdit() {
    const text = draft.trim()
    if (isBusy || !text || isTooLong) return

    if (text === message.content) {
      cancelEdit()
      return
    }

    setIsBusy(true)
    setError('')

    try {
      await editMessage(scope, message._id, text)
      setIsEditing(false)
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsBusy(false)
    }
  }

  async function handleDelete() {
    if (isBusy) return
     const confirmed = await confirmAction({
      title: 'Delete message',
      message: 'Delete this message for everyone? This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    setIsBusy(true)
    setError('')

    try {
            await deleteMessage(scope, message._id)
    } catch (err) {
      setError(getApiError(err).message)
      setIsBusy(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Escape') {
      cancelEdit()
    } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      saveEdit()
    }
  }
  const rowClass = [
    styles.message,
    highlighted ? styles.highlighted : '',
    grouped ? styles.grouped : '',
    selecting ? styles.selectable : '',
    selected ? styles.selected : '',
  ]
    .filter(Boolean)
    .join(' ')

  const rowEvents = {
    onClickCapture: handleRowClick,
    onPointerDown: handlePointerDown,
    onPointerUp: cancelPress,
    onPointerCancel: cancelPress,
    onPointerLeave: cancelPress,
  }

  const checkbox = selecting ? (
    <input
      type="checkbox"
      className={styles.check}
      checked={selected}
      readOnly
      aria-label="Select message"
    />
  ) : null

  if (message.deleted) {
    return (
            <li className={rowClass} data-message-id={message._id} {...rowEvents}>
        {checkbox}
        <Avatar name={authorName} src={message.author?.avatar} size="md" />

        <div className={styles.body}>
          <div className={styles.meta}>
            <span className={styles.author}>{authorName}</span>
            <time className={styles.time} dateTime={message.createdAt}>
              {formatTime(message.createdAt)}
            </time>
            {!selecting && onStartSelect && (
              <div className={styles.actions}>
                <button type="button" className={styles.actionButton} onClick={onStartSelect}>
                  Select
                </button>
              </div>
            )}
          </div>
          <p className={styles.deletedText}>
            {message.deletedByName
              ? `This message was deleted by ${message.deletedByName}`
              : 'This message was deleted'}
          </p>
        </div>
      </li>
    )
  }
  return (
        <li
      className={rowClass}
      {...rowEvents}
      data-message-id={message._id}
    >
      {checkbox}
      {grouped ? <div className={styles.gutter} /> : <Avatar name={authorName} src={message.author?.avatar} size="md" />}

      <div className={styles.body}>
        <div className={styles.meta}>
          <span className={styles.author}>{authorName}</span>
          <time className={styles.time} dateTime={message.createdAt}>
            {formatTime(message.createdAt)}
          </time>
          {message.editedAt && <span className={styles.edited}>(edited)</span>}

          {!isEditing && !selecting && (
            <div className={styles.actions}>
              {onStartSelect && (
                <button type="button" className={styles.actionButton} onClick={onStartSelect}>
                  Select
                </button>
              )}
              {onReply && isPlain && (
                <button type="button" className={styles.actionButton} onClick={onReply}>
                  Reply
                </button>
              )}
              {editable && (
                <button type="button" className={styles.actionButton} onClick={startEdit}>
                  Edit
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className={styles.actionButton}
                  onClick={handleDelete}
                  disabled={isBusy}
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
        {message.replyTo && (
          <ReplyPreview reply={message.replyTo} onJump={(id) => onJumpToReply?.(id)} />
        )}
        {isEditing ? (
          <div className={styles.editor}>
            <textarea
              className={styles.editInput}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Edit message"
              rows={1}
              autoFocus
            />
            <div className={styles.editFooter}>
              <span className={isTooLong ? styles.counterOver : styles.hint}>
                {isTooLong
                  ? `${draft.length - MAX_LENGTH} characters over the limit`
                  : 'Enter to save · Esc to cancel'}
              </span>
              <div className={styles.editButtons}>
                <button type="button" className={styles.cancelButton} onClick={cancelEdit}>
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.saveButton}
                  onClick={saveEdit}
                  disabled={isBusy || !draft.trim() || isTooLong}
                >
                  {isBusy ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        ) : message.content && isPlain ? (
          <p className={styles.content}>
                        <MentionText
              content={message.content}
              mentions={message.mentions}
              mentionsAll={message.mentionsAll}
            />
          </p>
        ) : null}

        {message.attachments.length > 0 && <AttachmentList attachments={message.attachments} />}
        {message.kind === 'poll' && message.poll && (
          <PollCard
            messageId={message._id}
            poll={message.poll}
            scope={scope}
            communityId={communityId}
            canManage={canManagePoll}
            onError={setError}
          />
        )}

                  {message.kind === 'schedule' && message.schedule && (
            <ScheduleCard
              messageId={message._id}
              schedule={message.schedule}
              scope={scope}
              communityId={communityId}
              canManage={canManagePoll}
              onError={setError}
            />
          )}
          
        <ReactionBar message={message} scope={scope} onError={setError} />
        {footer}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </li>
  )
}