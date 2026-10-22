import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useTeamStore } from '../store/team.store'

interface TeamEvent {
  communityId: string
  teamId?: string
}

export function useTeamRealtime(communityId: string | undefined) {
  useEffect(() => {
    if (!communityId) return

    const activeCommunityId = communityId

    function refresh(event?: TeamEvent) {
      if (event?.communityId && event.communityId !== activeCommunityId) return

      useTeamStore.getState().refreshTeams(activeCommunityId)
    }

    useTeamStore.getState().fetchTeams(activeCommunityId)

    socket.on('team:created', refresh)
    socket.on('team:updated', refresh)
    socket.on('team:members-changed', refresh)
    socket.on('team:deleted', refresh)
    socket.on('channel:access-changed', refresh)
    socket.on('connect', refresh)

    return () => {
      socket.off('team:created', refresh)
      socket.off('team:updated', refresh)
      socket.off('team:members-changed', refresh)
      socket.off('team:deleted', refresh)
      socket.off('channel:access-changed', refresh)
      socket.off('connect', refresh)
    }
  }, [communityId])
}