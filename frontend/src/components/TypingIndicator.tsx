import { useEffect, useState } from 'react'
import { socket } from '../services/socket'
import type { Message } from '../types/message'
import styles from '../styles/components/TypingIndicator.module.css'

interface TypingIndicatorProps {
  // The channel or conversation this indicator belongs to.
  scopeId: string
}

interface TypingUpdate {
  channelId?: string
  conversationId?: string
  userId: string
  displayName: string
  isTyping: boolean
}

const EXPIRE_MS = 4000

// The animated dots are shown next to this text, so it has no "…" of its own.
function describe(names: string[]) {
  if (names.length === 0) return ''
  if (names.length === 1) return `${names[0]} is typing`
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing`
  return 'Several people are typing'
}

export default function TypingIndicator({ scopeId }: TypingIndicatorProps) {
  const [typers, setTypers] = useState<Record<string, string>>({})

  useEffect(() => {
    const timers = new Map<string, number>()

    function clear(userId: string) {
      window.clearTimeout(timers.get(userId))
      timers.delete(userId)
      setTypers((current) => {
        if (!(userId in current)) return current
        const next = { ...current }
        delete next[userId]
        return next
      })
    }

    function handleUpdate({ channelId, conversationId, userId, displayName, isTyping }: TypingUpdate) {
      if ((channelId ?? conversationId) !== scopeId) return

      if (!isTyping) {
        clear(userId)
        return
      }

      setTypers((current) => ({ ...current, [userId]: displayName }))
      window.clearTimeout(timers.get(userId))
      timers.set(userId, window.setTimeout(() => clear(userId), EXPIRE_MS))
    }

    function handleNewMessage({ message }: { message: Message }) {
      const messageScope = message.channel ?? message.conversation
      if (messageScope === scopeId && message.author) clear(message.author._id)
    }

    socket.on('typing:update', handleUpdate)
    socket.on('message:new', handleNewMessage)

    return () => {
      socket.off('typing:update', handleUpdate)
      socket.off('message:new', handleNewMessage)
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [scopeId])

  const text = describe(Object.values(typers))

  return (
    <p className={styles.typing} aria-live="polite">
      {text && (
        <>
          <span className={styles.dots} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          {text}
        </>
      )}
    </p>
  )
}