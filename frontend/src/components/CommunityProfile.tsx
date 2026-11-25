import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCommunityProfile } from '../services/community.service'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import { canEditCommunity } from '../utils/permissions'
import Avatar from './Avatar'
import AvatarFrame from './AvatarFrame'
import Button from './Button'
import CommunityEditor from './CommunityEditor'
import type { CommunityProfileInfo } from '../types/community'
import styles from '../styles/components/CommunityProfile.module.css'

interface CommunityProfileProps {
  communityId: string
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function CommunityProfile({ communityId }: CommunityProfileProps) {
  const community = useCommunityStore((s) => s.communities.find((c) => c._id === communityId))

  const [info, setInfo] = useState<CommunityProfileInfo | null>(null)
  const [error, setError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getCommunityProfile(communityId)
        if (!ignore) {
          setInfo(data)
          setError('')
        }
      } catch (err) {
        if (!ignore) setError(getApiError(err).message)
      }
    }

    load()

    return () => {
      ignore = true
    }
  }, [communityId, attempt])

  if (!community) {
    return <p className={styles.status}>Loading…</p>
  }

  const canEdit = canEditCommunity(community.role)

  return (
    <div className={styles.page}>
      <Link to={`/communities/${communityId}`} className={styles.back}>
        ← Back to chat
      </Link>

      {isEditing && canEdit ? (
        <CommunityEditor community={community} onClose={() => setIsEditing(false)} />
      ) : (
        <section className={styles.card}>
          <AvatarFrame>
            <Avatar name={community.name} src={community.icon} size="xl" />
          </AvatarFrame>
          <h1 className={styles.name}>{community.name}</h1>

          {community.description ? (
            <p className={styles.description}>{community.description}</p>
          ) : (
            <p className={styles.muted}>No description yet.</p>
          )}

          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Members</dt>
              <dd>{info ? info.memberCount : '—'}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Created</dt>
              <dd>{formatDate(community.createdAt)}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Owner</dt>
              <dd>
                {info?.owner ? (
                  <Link to={`/users/${info.owner.userId}`} className={styles.owner}>
                    {info.owner.displayName || info.owner.username}
                  </Link>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>

          {error && (
            <div className={styles.error} role="alert">
              <p>{error}</p>
              <Button type="button" variant="ghost" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </Button>
            </div>
          )}

          {canEdit && (
            <div className={styles.action}>
              <Button type="button" onClick={() => setIsEditing(true)}>
                Edit community
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}