import { useEffect } from 'react'
import { socket } from '../services/socket'
import { usePresenceStore } from '../store/presence.store'

interface CheckResponse {
  ok: boolean
  userId?: string | null
  online?: boolean
}

export function useDirectPresence(conversationId: string) {
  useEffect(() => {
    const { setStatus, reset } = usePresenceStore.getState()

    function check() {
      socket.emit('presence:check', { conversationId }, (response: CheckResponse) => {
        if (!response?.ok || !response.userId) return
        setStatus(response.userId, response.online ? 'online' : 'offline')
      })
    }

    function handleUpdate({ userId, status }: { userId: string; status: 'online' | 'offline' }) {
      setStatus(userId, status)
    }

    socket.on('connect', check)
    socket.on('presence:update', handleUpdate)

    if (socket.connected) check()

    return () => {
      socket.off('connect', check)
      socket.off('presence:update', handleUpdate)
      reset()
    }
  }, [conversationId])
}