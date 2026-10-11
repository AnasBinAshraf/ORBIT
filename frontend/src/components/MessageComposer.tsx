import { useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useTypingEmitter } from '../hooks/useTypingEmitter'
import { useMessageStore } from '../store/message.store'
import { getApiError } from '../utils/getApiError'
import Button from './Button'
import styles from '../styles/components/MessageComposer.module.css'

interface MessageComposerProps {
  communityId: string
  channelId: string
  channelName: string
}

const MAX_LENGTH = 2000

export default function MessageComposer({
  communityId,
  channelId,
  channelName,
}: MessageComposerProps) {
  const sendMessage = useMessageStore((s) => s.sendMessage)
  const { notifyTyping, stopTyping } = useTypingEmitter(channelId)

  const [content, setContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const remaining = MAX_LENGTH - content.length
  const isTooLong = remaining < 0

  async function submit() {
    const text = content.trim()
    if (!text || isSending || isTooLong) return

    stopTyping()
    setIsSending(true)
    setError('')

    try {
      await sendMessage(communityId, channelId, text)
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

    if (value.trim()) notifyTyping()
    else stopTyping()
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
          placeholder={`Message #${channelName}`}
          aria-label={`Message #${channelName}`}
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