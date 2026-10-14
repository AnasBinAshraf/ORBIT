import { useCallback, useEffect, useRef } from 'react'
import { socket } from '../services/socket'

const THROTTLE_MS = 2000
const IDLE_MS = 3000

type TypingKind = 'channel' | 'conversation'

export function useTypingEmitter(kind: TypingKind, id: string) {
  const lastSent = useRef(0)
  const isTyping = useRef(false)
  const idleTimer = useRef<number | undefined>(undefined)

  const stopTyping = useCallback(() => {
    window.clearTimeout(idleTimer.current)

    if (isTyping.current && socket.connected) {
      socket.emit('typing:stop', kind === 'channel' ? { channelId: id } : { conversationId: id })
    }

    isTyping.current = false
    lastSent.current = 0
  }, [kind, id])

  const notifyTyping = useCallback(() => {
    if (!socket.connected) return

    const now = Date.now()
    if (now - lastSent.current >= THROTTLE_MS) {
      socket.emit('typing:start', kind === 'channel' ? { channelId: id } : { conversationId: id })
      lastSent.current = now
    }

    isTyping.current = true
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(stopTyping, IDLE_MS)
  }, [kind, id, stopTyping])

  // Closing the chat (or leaving the page) counts as stopping.
  useEffect(() => stopTyping, [stopTyping])

  return { notifyTyping, stopTyping }
}