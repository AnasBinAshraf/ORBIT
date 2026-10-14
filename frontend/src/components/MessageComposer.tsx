import { useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useMessageStore } from '../store/message.store'
import { getApiError } from '../utils/getApiError'
import type { MessageScope } from '../types/message'
import Button from './Button'
import styles from '../styles/components/MessageComposer.module.css'

interface MessageComposerProps {
  scope: MessageScope
  placeholder: string
  // Optional: only channels have typing indicators for now.
  typing?: {
    notifyTyping: () => void
    stopTyping: () => void
  }
}

const MAX_LENGTH = 2000

export default function MessageComposer({ scope, placeholder, typing }: MessageComposerProps) {
  const sendMessage = useMessageStore((s) => s.sendMessage)

  const [content, setContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const remaining = MAX_LENGTH - content.length
  const isTooLong = remaining < 0

  async function submit() {
    const text = content.trim()
    if (!text || isSending || isTooLong) return

    typing?.stopTyping()
    setIsSending(true)
    setError('')

    try {
      await sendMessage(scope, text)
      setContent('')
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

      <div className={styles.row}>
        <textarea
          className={styles.input}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          rows={1}
        />
        <Button type="submit" loading={isSending} disabled={!content.trim() || isTooLong}>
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