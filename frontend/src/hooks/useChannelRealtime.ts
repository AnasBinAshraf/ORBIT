import { useEffect } from 'react'
import { socket } from '../services/socket'
import { channelScope } from '../services/message.service'
import { useMessageStore } from '../store/message.store'
import type { Message, Poll, Reaction, Schedule } from '../types/message'

interface JoinResponse {
  ok: boolean
  error?: string
}

export function useChannelRealtime(communityId: string, channelId: string) {
  useEffect(() => {
    let hasJoinedBefore = false

    function join() {
      socket.emit('channel:join', { communityId, channelId }, (response: JoinResponse) => {
        if (!response?.ok) return

        // Back after a dropped connection: reload to pick up what we missed.
        if (hasJoinedBefore) {
          useMessageStore.getState().fetchMessages(channelScope(communityId, channelId))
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

    function handleDelete({ channelId: id, messageId }: { channelId: string; messageId: string }) {
      useMessageStore.getState().receiveDelete(id, messageId)
    }

        function handleReaction({
      channelId: id,
      messageId,
      reactions,
    }: {
      channelId: string
      messageId: string
      reactions: Reaction[]
    }) {
      useMessageStore.getState().receiveReaction(id, messageId, reactions)
    }
    function handlePoll({
      channelId: id,
      messageId,
      poll,
    }: {
      channelId: string
      messageId: string
      poll: Poll
    }) {
      useMessageStore.getState().receivePoll(id, messageId, poll)
    }
    
    function handleSchedule({
      channelId: id,
      messageId,
      schedule,
    }: {
      channelId: string
      messageId: string
      schedule: Schedule
    }) {
      useMessageStore.getState().receiveSchedule(id, messageId, schedule)
    }

    socket.on('connect', join)
    socket.on('message:new', handleNew)
    socket.on('message:edit', handleEdit)
    socket.on('message:tombstone', handleEdit)
    socket.on('message:delete', handleDelete)
    socket.on('message:reaction', handleReaction)
    socket.on('poll:updated', handlePoll)
    socket.on('schedule:updated', handleSchedule)
    if (socket.connected) join()

    return () => {
      socket.off('connect', join)
      socket.off('message:new', handleNew)
      socket.off('message:edit', handleEdit)
      socket.off('message:tombstone', handleEdit)
      socket.off('message:delete', handleDelete)
      socket.off('message:reaction', handleReaction)
      socket.off('poll:updated', handlePoll)
      socket.off('schedule:updated', handleSchedule)
      if (socket.connected) socket.emit('channel:leave', { channelId })
    }
  }, [communityId, channelId])
}