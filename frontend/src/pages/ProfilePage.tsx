import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import AvatarFrame from '../components/AvatarFrame'
import BlockToggle from '../components/BlockToggle'
import Button from '../components/Button'
import { startConversation } from '../services/conversation.service'
import { getProfile } from '../services/user.service'
import { useAuthStore } from '../store/auth.store'
import { useBlockStore } from '../store/block.store'
import { useConversationStore } from '../store/conversation.store'
import { getApiError } from '../utils/getApiError'
import type { PublicProfile } from '../types/user'
import styles from '../styles/ProfilePage.module.css'

function formatJoined(iso: string) {
  return new Date(iso).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })
}

function ProfileView({ userId }: { userId: string }) {
  const navigate = useNavigate()
  const currentUserId = useAuthStore((s) => s.user?._id)
  const upsertConversation = useConversationStore((s) => s.upsertConversation)
  const isBlocked = useBlockStore((s) => s.users.some((u) => u.userId === userId))
  const fetchBlocked = useBlockStore((s) => s.fetchBlocked)

  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [isMessaging, setIsMessaging] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    fetchBlocked()
  }, [fetchBlocked])

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getProfile(userId)
        if (!ignore) setProfile(data)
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
  }, [userId, attempt])

  function handleRetry() {
    setError('')
    setIsLoading(true)
    setAttempt((n) => n + 1)
  }

  async function handleMessage() {
    setActionError('')
    setIsMessaging(true)

    try {
      const conversation = await startConversation(userId)
      upsertConversation(conversation)
      navigate(`/dms/${conversation._id}`)
    } catch (err) {
      setActionError(getApiError(err).message)
      setIsMessaging(false)
    }
  }

  const isSelf = userId === currentUserId

  return (
    <main className={styles.page}>
      <Link to="/dashboard" className={styles.back}>
        ← Back to dashboard
      </Link>

      {isLoading && <p className={styles.status}>Loading profile…</p>}

      {error && (
        <div className={styles.status} role="alert">
          <p>{error}</p>
          <div className={styles.actions}>
            <Button type="button" variant="ghost" onClick={handleRetry}>
              Try again
            </Button>
          </div>
        </div>
      )}

      {profile && (
        <section className={styles.card}>
          <AvatarFrame>
            <Avatar name={profile.displayName} src={profile.avatar} size="xl" />
          </AvatarFrame>
          <h1 className={styles.name}>{profile.displayName}</h1>
          <p className={styles.username}>@{profile.username}</p>
          {profile.bio ? <p className={styles.bio}>{profile.bio}</p> : null}
          <p className={styles.muted}>Joined {formatJoined(profile.createdAt)}</p>

          {(isSelf || !isBlocked) && (
            <div className={styles.actions}>
              {isSelf ? (
                <Link to="/settings" className={styles.settingsLink}>
                  Edit profile
                </Link>
              ) : (
                <Button type="button" loading={isMessaging} onClick={handleMessage}>
                  Message
                </Button>
              )}
            </div>
          )}

          {!isSelf && (
            <div className={styles.actions}>
              <BlockToggle userId={userId} isBlocked={isBlocked} fullWidth />
            </div>
          )}

          {actionError && (
            <p className={styles.error} role="alert">
              {actionError}
            </p>
          )}
        </section>
      )}
    </main>
  )
}

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>()

  return <ProfileView key={userId} userId={userId ?? ''} />
}