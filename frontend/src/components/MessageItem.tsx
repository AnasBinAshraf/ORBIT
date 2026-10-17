import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useMessageStore } from '../store/message.store'
import { getApiError } from '../utils/getApiError'
import type { Message, MessageScope } from '../types/message'
import AttachmentList from './AttachmentList'
import ReactionBar from './ReactionBar'
import MentionText from './MentionText'
import styles from '../styles/components/MessageItem.module.css'

interface MessageItemProps {
  message: Message
  scope: MessageScope
  canEdit: boolean
  canDelete: boolean
  highlighted?: boolean
}

const MAX_LENGTH = 2000

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function MessageItem({
  message,
  scope,
  canEdit,
  canDelete,
  highlighted = false,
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
    if (!window.confirm('Delete this message? This cannot be undone.')) return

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

  return (
        <li
      className={highlighted ? `${styles.message} ${styles.highlighted}` : styles.message}
      data-message-id={message._id}
    >
      <span className={styles.avatar} aria-hidden="true">
        {authorName.charAt(0).toUpperCase()}
      </span>

      <div className={styles.body}>
        <div className={styles.meta}>
          <span className={styles.author}>{authorName}</span>
          <time className={styles.time} dateTime={message.createdAt}>
            {formatTime(message.createdAt)}
          </time>
          {message.editedAt && <span className={styles.edited}>(edited)</span>}

          {!isEditing && (canEdit || canDelete) && (
            <div className={styles.actions}>
              {canEdit && (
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
        ) : message.content ? (
          <p className={styles.content}>
            <MentionText content={message.content} mentions={message.mentions} />
          </p>
        ) : null}

        {message.attachments.length > 0 && <AttachmentList attachments={message.attachments} />}
        <ReactionBar message={message} scope={scope} onError={setError} />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </li>
  )
}