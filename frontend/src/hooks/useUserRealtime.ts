import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import { useConversationStore } from '../store/conversation.store'
import { useMessageStore } from '../store/message.store'
import type { Community, CommunityDetails } from '../types/community'
import type { Conversation, ConversationReceipt } from '../types/conversation'
import type { ProfileUpdate } from '../types/user'
import { useChannelStore } from '../store/channel.store'

export function useUserRealtime() {
  useEffect(() => {
    function handleAdded({ community }: { community: Community }) {
      useCommunityStore.getState().addCommunity(community)
    }

    function handleRemoved({ communityId }: { communityId: string }) {
      useCommunityStore.getState().removeCommunity(communityId)
    }

    function handleCommunityUpdated({ community }: { community: CommunityDetails }) {
      useCommunityStore.getState().patchCommunity(community._id, community)
    }

    function handleConversationUpdated({ conversation }: { conversation: Conversation }) {
      useConversationStore.getState().upsertConversation(conversation)
    }

    function handleConversationRequest({ conversation }: { conversation: Conversation }) {
      useConversationStore.getState().upsertConversation(conversation)
    }

    function handleConversationDeclined({ conversationId }: { conversationId: string }) {
      useConversationStore.getState().removeConversation(conversationId)
    }

    function handleConversationRead({
      conversationId,
      receipt,
    }: {
      conversationId: string
      receipt: ConversationReceipt
    }) {
      useConversationStore.getState().setReceipt(conversationId, receipt)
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

    function handleUserUpdated({ user }: { user: ProfileUpdate }) {
      const auth = useAuthStore.getState()

      if (auth.user?._id === user.userId) {
        auth.setUser({
          ...auth.user,
          displayName: user.displayName,
          avatar: user.avatar,
          bio: user.bio,
        })
      }

      useMessageStore
        .getState()
        .patchAuthor(user.userId, { displayName: user.displayName, avatar: user.avatar })
      useConversationStore.getState().patchPartner(user.userId, user.displayName)
    }

    function handleConnect() {
      useCommunityStore.getState().fetchCommunities()
      useConversationStore.getState().fetchConversations()
    }

    socket.on('community:added', handleAdded)
    socket.on('community:removed', handleRemoved)
    socket.on('community:updated', handleCommunityUpdated)
    socket.on('conversation:updated', handleConversationUpdated)
    socket.on('conversation:request', handleConversationRequest)
    socket.on('conversation:declined', handleConversationDeclined)
    socket.on('conversation:read', handleConversationRead)  
    socket.on('channel:activity', handleChannelActivity)
    socket.on('user:updated', handleUserUpdated)
    socket.on('connect', handleConnect)

    return () => {
      socket.off('community:added', handleAdded)
      socket.off('community:removed', handleRemoved)
      socket.off('community:updated', handleCommunityUpdated)
      socket.off('conversation:updated', handleConversationUpdated)
      socket.off('conversation:request', handleConversationRequest)
      socket.off('conversation:declined', handleConversationDeclined)
      socket.off('conversation:read', handleConversationRead)
      socket.off('channel:activity', handleChannelActivity)
      socket.off('user:updated', handleUserUpdated)
      socket.off('connect', handleConnect)
    }
  }, [])
}