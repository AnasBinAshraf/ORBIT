import { useEffect, useState } from 'react'
import { getMembers } from '../services/community.service'
import { socket } from '../services/socket'
import type { CommunityMember } from '../types/community'

interface MemberEvent {
  communityId: string
  member: CommunityMember
}

interface MemberLeftEvent {
  communityId: string
  userId: string
}

export function useCommunityMembers(communityId?: string) {
  const [members, setMembers] = useState<CommunityMember[] | null>(null)

  useEffect(() => {
        if (!communityId) return

    const activeCommunityId = communityId
    let ignore = false

    function load() {
      getMembers(activeCommunityId)
        .then((data) => {
          if (!ignore) setMembers(data)
        })
        .catch(() => {})
    }

    function upsert({ communityId: id, member }: MemberEvent) {
      if (id !== communityId) return

      setMembers((current) =>
        current && [...current.filter((m) => m.userId !== member.userId), member],
      )
    }

    function remove({ communityId: id, userId }: MemberLeftEvent) {
      if (id !== communityId) return

      setMembers((current) => current && current.filter((m) => m.userId !== userId))
    }

    load()

    socket.on('member:joined', upsert)
    socket.on('member:updated', upsert)
    socket.on('member:left', remove)
    socket.on('connect', load)

    return () => {
      ignore = true
      socket.off('member:joined', upsert)
      socket.off('member:updated', upsert)
      socket.off('member:left', remove)
      socket.off('connect', load)
    }
  }, [communityId])

  return members
}