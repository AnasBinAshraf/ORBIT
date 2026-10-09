import { useEffect, useState } from 'react'
import { getMembers } from '../services/community.service'
import { getApiError } from '../utils/getApiError'
import Button from './Button'
import type { CommunityMember, CommunityRole } from '../types/community'
import styles from '../styles/components/MembersPanel.module.css'

interface MembersPanelProps {
  communityId: string
}

const ROLE_LABELS: Record<CommunityRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  moderator: 'Mod',
  member: 'Member',
}

function getInitial(member: CommunityMember) {
  return (member.displayName || member.username).charAt(0).toUpperCase()
}

export default function MembersPanel({ communityId }: MembersPanelProps) {
  const [members, setMembers] = useState<CommunityMember[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getMembers(communityId)
        if (!ignore) setMembers(data)
      } catch (err) {
        if (!ignore) setError(getApiError(err).message)
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    load()

    return () => {
      ignore = true
    }
  }, [communityId, attempt])

  function handleRetry() {
    setError('')
    setIsLoading(true)
    setAttempt((n) => n + 1)
  }

  return (
    <aside className={styles.panel}>
      <h2 className={styles.heading}>
        Members{!isLoading && !error && ` — ${members.length}`}
      </h2>

      {isLoading && <p className={styles.status}>Loading members...</p>}

      {error && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <Button type="button" variant="ghost" onClick={handleRetry}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && members.length === 0 && (
        <p className={styles.status}>No members yet.</p>
      )}

      <ul className={styles.list}>
        {members.map((member) => (
          <li key={member.userId} className={styles.member}>
            {member.avatar ? (
              <img className={styles.avatar} src={member.avatar} alt="" />
            ) : (
              <span className={styles.avatarFallback} aria-hidden="true">
                {getInitial(member)}
              </span>
            )}

            <div className={styles.info}>
              <span className={styles.name}>{member.displayName || member.username}</span>
              <span className={styles.username}>@{member.username}</span>
            </div>

            {member.role !== 'member' && (
              <span className={styles.badge}>{ROLE_LABELS[member.role]}</span>
            )}
          </li>
        ))}
      </ul>
    </aside>
  )
}