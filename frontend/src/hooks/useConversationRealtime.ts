import { useEffect } from 'react'
import { socket } from '../services/socket'
import { conversationScope } from '../services/message.service'
import { useMessageStore } from '../store/message.store'
import type { Message, Reaction } from '../types/message'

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

        function handleReaction({
      conversationId: id,
      messageId,
      reactions,
    }: {
      conversationId: string
      messageId: string
      reactions: Reaction[]
    }) {
      useMessageStore.getState().receiveReaction(id, messageId, reactions)
    }

    socket.on('connect', join)
    socket.on('message:new', handleNew)
    socket.on('message:edit', handleEdit)
    socket.on('message:tombstone', handleEdit)
    socket.on('message:delete', handleDelete)
    socket.on('message:reaction', handleReaction)

    if (socket.connected) join()

    return () => {
      socket.off('connect', join)
      socket.off('message:new', handleNew)
      socket.off('message:edit', handleEdit)
      socket.off('message:tombstone', handleEdit)
      socket.off('message:delete', handleDelete)
      socket.off('message:reaction', handleReaction)

      if (socket.connected) socket.emit('conversation:leave', { conversationId })
    }
  }, [conversationId])
}