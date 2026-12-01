import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { socket } from '../services/socket'
import { useAuthStore } from '../store/auth.store'
import { useChannelStore } from '../store/channel.store'
import { useCommunityStore } from '../store/community.store'
import type { CommunityMember } from '../types/community'

interface MemberEvent {
  communityId: string
  member: CommunityMember
}

interface MemberLeftEvent {
  communityId: string
  userId: string
}
interface ChannelUpdatedEvent {
  communityId: string
  channelId: string
  announcementOnly: boolean
}
export function useCommunityRealtime(communityId: string | undefined) {
  const navigate = useNavigate()

  useEffect(() => {
    if (!communityId) return

    function join() {
      socket.emit('community:join', { communityId })
    }

    function handleUpdated({ communityId: id, member }: MemberEvent) {
      if (id !== communityId) return

      const store = useCommunityStore.getState()
      const me = useAuthStore.getState().user?._id

      if (member.role === 'owner') store.patchCommunity(id, { owner: member.userId })
      if (member.userId === me) store.patchCommunity(id, { role: member.role })
    }

    function handleLeft({ communityId: id, userId }: MemberLeftEvent) {
      if (id !== communityId) return
      if (userId !== useAuthStore.getState().user?._id) return

      useCommunityStore.getState().removeCommunity(id)
      navigate('/dashboard', { replace: true })
    }

    function handleDeleted({ communityId: id }: { communityId: string }) {
      if (id !== communityId) return

      useCommunityStore.getState().removeCommunity(id)
      navigate('/dashboard', { replace: true })
    }

    function handleAccessChanged({ communityId: id }: { communityId: string }) {
      if (id !== communityId) return

      useChannelStore.getState().refreshChannels(id)
    }
    function handleChannelUpdated({ communityId: id, channelId, announcementOnly }: ChannelUpdatedEvent) {
      if (id !== communityId) return

      useChannelStore.getState().patchChannel(id, channelId, { announcementOnly })
    }
    socket.on('connect', join)
    socket.on('member:updated', handleUpdated)
    socket.on('member:left', handleLeft)
    socket.on('community:deleted', handleDeleted)
    socket.on('channel:access-changed', handleAccessChanged)
    socket.on('channel:updated', handleChannelUpdated)
    if (socket.connected) join()

    return () => {
      socket.off('connect', join)
      socket.off('member:updated', handleUpdated)
      socket.off('member:left', handleLeft)
      socket.off('community:deleted', handleDeleted)
      socket.off('channel:access-changed', handleAccessChanged)
      socket.off('channel:updated', handleChannelUpdated)
      if (socket.connected) socket.emit('community:leave', { communityId })
    }
  }, [communityId, navigate])
}