import { useEffect, useState } from 'react'
import { getMembers } from '../services/community.service'
import type { CommunityMember } from '../types/community'

// Loads the member list once, for the @mention suggestions.
export function useCommunityMembers(communityId?: string) {
  const [members, setMembers] = useState<CommunityMember[]>([])

  useEffect(() => {
    if (!communityId) return

    let ignore = false

    getMembers(communityId)
      .then((data) => {
        if (!ignore) setMembers(data)
      })
      .catch(() => {
        // Suggestions are a convenience: without them, typing @name still works.
      })

    return () => {
      ignore = true
    }
  }, [communityId])

  return communityId ? members : []
}