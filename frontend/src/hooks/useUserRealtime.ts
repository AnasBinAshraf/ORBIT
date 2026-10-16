import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useCommunityStore } from '../store/community.store'
import { useConversationStore } from '../store/conversation.store'
import type { Community } from '../types/community'
import type { Conversation } from '../types/conversation'
import { useChannelStore } from '../store/channel.store'

export function useUserRealtime() {
  useEffect(() => {
    function handleAdded({ community }: { community: Community }) {
      useCommunityStore.getState().addCommunity(community)
    }

    function handleRemoved({ communityId }: { communityId: string }) {
      useCommunityStore.getState().removeCommunity(communityId)
    }

    function handleConversationUpdated({ conversation }: { conversation: Conversation }) {
      useConversationStore.getState().upsertConversation(conversation)
    }

    function handleChannelActivity({
      communityId,
      channelId,
    }: {
      communityId: string
      channelId: string
    }) {
      const channelStore = useChannelStore.getState()
      if (channelStore.activeChannelId === channelId) return

      channelStore.bumpUnread(communityId, channelId)
      useCommunityStore.getState().bumpUnread(communityId)
    }

    function handleConnect() {
      useCommunityStore.getState().fetchCommunities()
      useConversationStore.getState().fetchConversations()
    }

    socket.on('community:added', handleAdded)
    socket.on('community:removed', handleRemoved)
    socket.on('conversation:updated', handleConversationUpdated)
    socket.on('channel:activity', handleChannelActivity)
    socket.on('connect', handleConnect)

    return () => {
      socket.off('community:added', handleAdded)
      socket.off('community:removed', handleRemoved)
      socket.off('conversation:updated', handleConversationUpdated)
      socket.off('channel:activity', handleChannelActivity)
      socket.off('connect', handleConnect)
    }
  }, [])
}