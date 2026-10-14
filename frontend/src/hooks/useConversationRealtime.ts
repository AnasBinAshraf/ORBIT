import { useEffect } from 'react'
import { socket } from '../services/socket'
import { conversationScope } from '../services/message.service'
import { useMessageStore } from '../store/message.store'
import type { Message } from '../types/message'

interface JoinResponse {
  ok: boolean
  error?: string
}

export function useConversationRealtime(conversationId: string) {
  useEffect(() => {
    let hasJoinedBefore = false

    function join() {
      socket.emit('conversation:join', { conversationId }, (response: JoinResponse) => {
        if (!response?.ok) return

        // Back after a dropped connection: reload to pick up what we missed.
        if (hasJoinedBefore) {
          useMessageStore.getState().fetchMessages(conversationScope(conversationId))
        }
        hasJoinedBefore = true
      })
    }

    function handleNew({ message }: { message: Message }) {
      useMessageStore.getState().receiveNew(message)
    }

    function handleEdit({ message }: { message: Message }) {
      useMessageStore.getState().receiveEdit(message)
    }

    function handleDelete({
      conversationId: id,
      messageId,
    }: {
      conversationId: string
      messageId: string
    }) {
      useMessageStore.getState().receiveDelete(id, messageId)
    }

    socket.on('connect', join)
    socket.on('message:new', handleNew)
    socket.on('message:edit', handleEdit)
    socket.on('message:delete', handleDelete)

    if (socket.connected) join()

    return () => {
      socket.off('connect', join)
      socket.off('message:new', handleNew)
      socket.off('message:edit', handleEdit)
      socket.off('message:delete', handleDelete)

      if (socket.connected) socket.emit('conversation:leave', { conversationId })
    }
  }, [conversationId])
}