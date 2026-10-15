import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useMessageStore } from '../store/message.store'
import { FILE_INPUT_ACCEPT, formatFileSize, getFileError } from '../utils/attachments'
import { getApiError } from '../utils/getApiError'
import type { MessageScope } from '../types/message'
import Button from './Button'
import EmojiPicker from './EmojiPicker'
import styles from '../styles/components/MessageComposer.module.css'

interface MessageComposerProps {
  scope: MessageScope
  placeholder: string
  // Optional: only channels and DMs that pass this get typing indicators.
  typing?: {
    notifyTyping: () => void
    stopTyping: () => void
  }
}

const MAX_LENGTH = 2000

export default function MessageComposer({ scope, placeholder, typing }: MessageComposerProps) {
  const sendMessage = useMessageStore((s) => s.sendMessage)
  const sendAttachment = useMessageStore((s) => s.sendAttachment)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const remaining = MAX_LENGTH - content.length
  const isTooLong = remaining < 0
  const canSend = (content.trim().length > 0 || file !== null) && !isTooLong

  async function submit() {
    const text = content.trim()
    if (!canSend || isSending) return

    typing?.stopTyping()
    setIsSending(true)
    setError('')

    try {
      if (file) await sendAttachment(scope, file, text)
      else await sendMessage(scope, text)

      setContent('')
      setFile(null)
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsSending(false)
    }
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const value = event.target.value
    setContent(value)

    if (value.trim()) typing?.notifyTyping()
    else typing?.stopTyping()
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

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {file && (
        <div className={styles.file}>
          <span className={styles.fileName}>{file.name}</span>
          <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
          <button
            type="button"
            className={styles.fileRemove}
            onClick={() => setFile(null)}
            disabled={isSending}
            aria-label="Remove attachment"
          >
            ×
          </button>
        </div>
      )}

      <div className={styles.row}>
        <input
          ref={fileInputRef}
          type="file"
          accept={FILE_INPUT_ACCEPT}
          onChange={handleFileChange}
          hidden
        />
        <button
          type="button"
          className={styles.attachButton}
          onClick={() => fileInputRef.current?.click()}
          disabled={isSending}
          aria-label="Attach an image or PDF"
          title="Attach an image or PDF"
        >
          +
        </button>
        <EmojiPicker onSelect={insertEmoji} disabled={isSending} />
        <textarea
          ref={textareaRef}
          className={styles.input}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={file ? 'Add a caption (optional)' : placeholder}
          aria-label={placeholder}
          rows={1}
        />
        <Button type="submit" loading={isSending} disabled={!canSend}>
          Send
        </Button>
      </div>

      {remaining <= 200 && (
        <p
          className={isTooLong ? `${styles.counter} ${styles.counterOver}` : styles.counter}
          aria-live="polite"
        >
          {isTooLong
            ? `${-remaining} characters over the ${MAX_LENGTH} limit`
            : `${remaining} characters left`}
        </p>
      )}
    </form>
  )
}