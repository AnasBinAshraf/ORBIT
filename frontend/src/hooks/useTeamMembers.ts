import { useCallback, useEffect, useState } from 'react'
import { getTeamMembers } from '../services/team.service'
import { socket } from '../services/socket'
import { getApiError } from '../utils/getApiError'
import type { TeamMember } from '../types/team'

interface TeamEvent {
  communityId: string
  teamId: string
}

export function useTeamMembers(communityId: string, teamId: string) {
  const [members, setMembers] = useState<TeamMember[] | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false

    function load() {
      getTeamMembers(communityId, teamId)
        .then((data) => {
          if (ignore) return
          setMembers(data)
          setError('')
        })
        .catch((err) => {
          if (!ignore) setError(getApiError(err).message)
        })
    }

    function handleChanged(event: TeamEvent) {
      if (event.teamId === teamId) load()
    }

    load()

    socket.on('team:members-changed', handleChanged)
    socket.on('connect', load)

    return () => {
      ignore = true
      socket.off('team:members-changed', handleChanged)
      socket.off('connect', load)
    }
  }, [communityId, teamId, version])

  const reload = useCallback(() => setVersion((n) => n + 1), [])

  return { members, error, reload }
}