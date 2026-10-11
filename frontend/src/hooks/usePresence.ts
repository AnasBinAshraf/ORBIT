import { useEffect } from 'react'
import { socket } from '../services/socket'
import { usePresenceStore } from '../store/presence.store'
import type { CommunityMember } from '../types/community'

export function usePresence(communityId: string | undefined) {
  useEffect(() => {
    if (!communityId) return

    const { setOnline, setStatus, reset } = usePresenceStore.getState()

    function handleSync({
      communityId: id,
      onlineUserIds,
    }: {
      communityId: string
      onlineUserIds: string[]
    }) {
      if (id === communityId) setOnline(onlineUserIds)
    }

    function handleUpdate({ userId, status }: { userId: string; status: 'online' | 'offline' }) {
      setStatus(userId, status)
    }

    // Someone who just joined is using the app, so they are online.
    function handleJoined({
      communityId: id,
      member,
    }: {
      communityId: string
      member: CommunityMember
    }) {
      if (id === communityId) setStatus(member.userId, 'online')
    }

    socket.on('presence:sync', handleSync)
    socket.on('presence:update', handleUpdate)
    socket.on('member:joined', handleJoined)

    return () => {
      socket.off('presence:sync', handleSync)
      socket.off('presence:update', handleUpdate)
      socket.off('member:joined', handleJoined)
      reset()
    }
  }, [communityId])
}