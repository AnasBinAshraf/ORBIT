import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useCommunityStore } from '../store/community.store'
import type { Community } from '../types/community'

export function useUserRealtime() {
  useEffect(() => {
    function handleAdded({ community }: { community: Community }) {
      useCommunityStore.getState().addCommunity(community)
    }

    function handleRemoved({ communityId }: { communityId: string }) {
      useCommunityStore.getState().removeCommunity(communityId)
    }

    function handleConnect() {
      useCommunityStore.getState().fetchCommunities()
    }

    socket.on('community:added', handleAdded)
    socket.on('community:removed', handleRemoved)
    socket.on('connect', handleConnect)

    return () => {
      socket.off('community:added', handleAdded)
      socket.off('community:removed', handleRemoved)
      socket.off('connect', handleConnect)
    }
  }, [])
}