import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent, SyntheticEvent } from 'react'
import { useCommunityMembers } from '../hooks/useCommunityMembers'
import { useVoiceRecorder } from '../hooks/useVoiceRecorder'
import type { VoiceRecording } from '../hooks/useVoiceRecorder'
import { useCommunityStore } from '../store/community.store'
import { useAuthStore } from '../store/auth.store'
import { useMessageStore } from '../store/message.store'
import { useSelectionStore } from '../store/selection.store'
import { useReplyStore } from '../store/reply.store'
import { FILE_INPUT_ACCEPT, formatFileSize, getFileError } from '../utils/attachments'
import { getMentionQuery } from '../utils/mentions'
import type { MentionQuery } from '../utils/mentions'
import type { CommunityMember } from '../types/community'
import type { MessageScope } from '../types/message'
import AttachMenu from './AttachMenu'
import EmojiPicker from './EmojiPicker'
import MentionSuggestions from './MentionSuggestions'
import VoiceRecorderBar from './VoiceRecorderBar'
import styles from '../styles/components/MessageComposer.module.css'

interface MessageComposerProps {
  scope: MessageScope
  placeholder: string
  // Only channels pass this: it turns on @mention suggestions.
  communityId?: string
  onCreatePoll?: () => void
  onCreateSchedule?: () => void
  // Optional: only channels and DMs that pass this get typing indicators.
  typing?: {
    notifyTyping: () => void
    stopTyping: () => void
  }
}

const MAX_LENGTH = 2000
const MAX_SUGGESTIONS = 6

const STAFF_ROLES = ['owner', 'admin', 'moderator']

const EVERYONE: CommunityMember = {
  userId: 'everyone',
  username: 'everyone',
  displayName: 'Everyone',
  avatar: '',
  role: 'member',
  joinedAt: '',
}
function characters(count: number) {
  return `${count} ${count === 1 ? 'character' : 'characters'}`
}

export default function MessageComposer({
  scope,
  placeholder,
  communityId,
  onCreatePoll,
  onCreateSchedule,
  typing,
}: MessageComposerProps) {
  const sendMessage = useMessageStore((s) => s.sendMessage)
  const sendAttachment = useMessageStore((s) => s.sendAttachment)
  const sendVoiceNote = useMessageStore((s) => s.sendVoiceNote)
  const currentUserId = useAuthStore((s) => s.user?._id)
  const isSelecting = useSelectionStore((s) => s.isSelecting)
  const replyTarget = useReplyStore((s) => (s.target?.scopeId === scope.id ? s.target : null))
  const clearReply = useReplyStore((s) => s.clear)
  const members = useCommunityMembers(communityId)
  const role = useCommunityStore((s) => s.communities.find((c) => c._id === communityId)?.role)
  const canMentionAll = role !== undefined && STAFF_ROLES.includes(role)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [mentionQuery, setMentionQuery] = useState<MentionQuery | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const replyId = replyTarget?.messageId

  useEffect(() => {
    if (replyId) textareaRef.current?.focus()
  }, [replyId])
  const remaining = MAX_LENGTH - content.length
  const isTooLong = remaining < 0
  const canSend = (content.trim().length > 0 || file !== null) && !isTooLong

  function sendRecording(recording: VoiceRecording) {
    typing?.stopTyping()
    void sendVoiceNote(
      scope,
      recording.file,
      recording.duration,
      recording.waveform,
      replyTarget?.messageId,
    )
    clearReply()
  }

  const recorder = useVoiceRecorder(sendRecording)
  const isRecording = recorder.status === 'recording'
  const cancelRecording = recorder.cancel

  useEffect(() => () => cancelRecording(), [scope.id, cancelRecording])
  const suggestions = useMemo(() => {
    if (!mentionQuery) return []
    const query = mentionQuery.query.toLowerCase()
    const everyone =
      canMentionAll && ('everyone'.startsWith(query) || 'all'.startsWith(query)) ? [EVERYONE] : []

    const matching = (members ?? []).filter(
      (member) =>
        member.userId !== currentUserId &&
        (member.username.startsWith(query) || member.displayName.toLowerCase().includes(query)),
    )

    return [...everyone, ...matching].slice(0, MAX_SUGGESTIONS)
  }, [members, mentionQuery, currentUserId, canMentionAll])
  function submit() {
    const text = content.trim()
    if (!canSend) return

    typing?.stopTyping()
    setError('')

    if (file) void sendAttachment(scope, file, text, replyTarget?.messageId)
    else void sendMessage(scope, text, replyTarget?.messageId)

    setContent('')
    clearReply()
    setFile(null)
    setMentionQuery(null)
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const value = event.target.value
    setContent(value)

    if (value.trim()) typing?.notifyTyping()
    else typing?.stopTyping()
  }

  // Runs whenever the caret or text changes, so the suggestions follow the cursor.
  function updateMention(event: SyntheticEvent<HTMLTextAreaElement>) {
    if (!communityId) return

    const { value, selectionStart } = event.currentTarget
    const next = getMentionQuery(value, selectionStart)
    const unchanged =
      next?.start === mentionQuery?.start && next?.query === mentionQuery?.query

    if (unchanged) return

    setMentionQuery(next)
    setActiveIndex(0)
  }

  function pickMention(member: CommunityMember) {
    const input = textareaRef.current
    if (!input || !mentionQuery) return

    const before = content.slice(0, mentionQuery.start)
    const after = content.slice(input.selectionStart)
    const inserted = `@${member.username} `
    const caret = before.length + inserted.length

    setContent(before + inserted + after)
    setMentionQuery(null)
    typing?.notifyTyping()

    requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(caret, caret)
    })
  }

  // Returns true when the key was used by the suggestion list.
  function handleMentionKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (suggestions.length === 0 || event.nativeEvent.isComposing) return false

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1
      event.preventDefault()
      setActiveIndex((index) => (index + step + suggestions.length) % suggestions.length)
      return true
    }

    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      pickMention(suggestions[activeIndex])
      return true
    }

    if (event.key === 'Escape') {
      setMentionQuery(null)
      return true
    }

    return false
  }

  // Insert at the caret (or replace the selection), then put the caret after the emoji.
  function insertEmoji(emoji: string) {
    const input = textareaRef.current
    const start = input?.selectionStart ?? content.length
    const end = input?.selectionEnd ?? content.length
    const caret = start + emoji.length

    setContent(content.slice(0, start) + emoji + content.slice(end))
    typing?.notifyTyping()

    requestAnimationFrame(() => {
      input?.focus()
      input?.setSelectionRange(caret, caret)
    })
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    // Reset so picking the same file again still fires a change event.
    event.target.value = ''
    if (!selected) return

    const problem = getFileError(selected)
    if (problem) {
      setError(problem)
      return
    }

    setError('')
    setFile(selected)
  }
  function startRecording() {
    setError('')
    void recorder.start()
  }

  async function finishRecording() {
    const recording = await recorder.stop()

    if (recording) sendRecording(recording)
  }
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (handleMentionKey(event)) return

    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form
      className={styles.composer}
      data-call-avoid
      onSubmit={handleSubmit}
      style={isSelecting ? { display: 'none' } : undefined}
    >
      {(error || recorder.error) && (
        <p className={styles.error} role="alert">
          {error || recorder.error}
        </p>
      )}
      {replyTarget && (
        <div className={styles.reply}>
          <div className={styles.replyText}>
            <span className={styles.replyName}>Replying to {replyTarget.authorName}</span>
            <span className={styles.replySnippet}>{replyTarget.snippet}</span>
          </div>
          <button
            type="button"
            className={styles.fileRemove}
            onClick={clearReply}
            aria-label="Cancel reply"
          >
            ×
          </button>
        </div>
      )}
      {file && (
        <div className={styles.file}>
          <span className={styles.fileName}>{file.name}</span>
          <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
          <button
            type="button"
            className={styles.fileRemove}
            onClick={() => setFile(null)}
            aria-label="Remove attachment"
          >
            ×
          </button>
        </div>
      )}

      <MentionSuggestions
        members={suggestions}
        activeIndex={activeIndex}
        onPick={pickMention}
        onHover={setActiveIndex}
      />

      {isRecording && (
        <div className={styles.row}>
          <VoiceRecorderBar
            seconds={recorder.seconds}
            levels={recorder.levels}
            onCancel={recorder.cancel}
            onSend={() => void finishRecording()}
          />
        </div>
      )}

      <div className={styles.row} style={isRecording ? { display: 'none' } : undefined}>
        <input
          ref={fileInputRef}
          type="file"
          accept={FILE_INPUT_ACCEPT}
          onChange={handleFileChange}
          hidden
        />
        <AttachMenu
          onUpload={() => fileInputRef.current?.click()}
          onPoll={onCreatePoll}
          onSchedule={onCreateSchedule}
        />
        <span className={styles.divider} aria-hidden="true" />
        <textarea
          ref={textareaRef}
          className={styles.input}
          value={content}
          onChange={handleChange}
          onSelect={updateMention}
          onKeyDown={handleKeyDown}
          placeholder={file ? 'Add a caption (optional)' : placeholder}
          aria-label={placeholder}
          rows={1}
        />
        <EmojiPicker onSelect={insertEmoji} />
        <button
          type="button"
          className={styles.micButton}
          onClick={startRecording}
          disabled={canSend || recorder.status === 'starting'}
          aria-label="Record a voice message"
          title="Record a voice message"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0" />
            <path d="M12 18v3" />
          </svg>
        </button>
        <button
          type="submit"
          className={styles.sendButton}
          disabled={!canSend}
          aria-label="Send message"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </button>
      </div>

      {remaining <= 200 && (
        <p
          className={isTooLong ? `${styles.counter} ${styles.counterOver}` : styles.counter}
          aria-live="polite"
        >
          {isTooLong
            ? `${characters(-remaining)} over the ${MAX_LENGTH} limit`
            : `${characters(remaining)} left`}
        </p>
      )}
    </form>
  )
}