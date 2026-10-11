import { useCallback, useEffect, useRef } from 'react'
import { socket } from '../services/socket'

const THROTTLE_MS = 2000
const IDLE_MS = 3000

export function useTypingEmitter(channelId: string) {
  const lastSent = useRef(0)
  const isTyping = useRef(false)
  const idleTimer = useRef<number | undefined>(undefined)

  const stopTyping = useCallback(() => {
    window.clearTimeout(idleTimer.current)

    if (isTyping.current && socket.connected) {
      socket.emit('typing:stop', { channelId })
    }

    isTyping.current = false
    lastSent.current = 0
  }, [channelId])

  const notifyTyping = useCallback(() => {
    if (!socket.connected) return

    const now = Date.now()
    if (now - lastSent.current >= THROTTLE_MS) {
      socket.emit('typing:start', { channelId })
      lastSent.current = now
    }

    isTyping.current = true
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(stopTyping, IDLE_MS)
  }, [channelId, stopTyping])

  // Closing the channel (or leaving the page) counts as stopping.
  useEffect(() => stopTyping, [stopTyping])

  return { notifyTyping, stopTyping }
}