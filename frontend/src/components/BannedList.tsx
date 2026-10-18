import { useEffect, useState } from 'react'
import { getBans, unbanMember } from '../services/community.service'
import { getApiError } from '../utils/getApiError'
import Avatar from './Avatar'
import type { BannedUser } from '../types/community'
import styles from '../styles/components/BannedList.module.css'

interface BannedListProps {
  communityId: string
  refreshKey: number
}

function getName(user: BannedUser) {
  return user.displayName || user.username
}

export default function BannedList({ communityId, refreshKey }: BannedListProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [bans, setBans] = useState<BannedUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return

    let ignore = false

    async function load() {
      try {
        const data = await getBans(communityId)
        if (!ignore) {
          setBans(data)
          setError('')
        }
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
  }, [communityId, isOpen, refreshKey])

  async function handleUnban(user: BannedUser) {
    setError('')
    setPendingUserId(user.userId)

    try {
      await unbanMember(communityId, user.userId)
      setBans((current) => current.filter((ban) => ban.userId !== user.userId))
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setPendingUserId(null)
    }
  }

  return (
    <section className={styles.section}>
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
      >
        <span>Banned users</span>
        <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
      </button>

      {isOpen && (
        <div className={styles.body}>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          {isLoading && <p className={styles.status}>Loading bans...</p>}

          {!isLoading && !error && bans.length === 0 && (
            <p className={styles.status}>Nobody is banned.</p>
          )}

          <ul className={styles.list}>
            {bans.map((user) => (
              <li key={user.userId} className={styles.item}>
                <Avatar name={getName(user)} src={user.avatar} size="sm" />
                <div className={styles.info}>
                  <span className={styles.name}>{getName(user)}</span>
                  <span className={styles.meta}>
                    {user.reason || 'No reason given'} ·{' '}
                    {new Date(user.bannedAt).toLocaleDateString()}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.unban}
                  disabled={pendingUserId === user.userId}
                  onClick={() => handleUnban(user)}
                >
                  Unban
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}