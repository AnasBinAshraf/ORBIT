import { useEffect, useState } from 'react'
import Avatar from './Avatar'
import { useBlockStore } from '../store/block.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/BlockedUsers.module.css'

export default function BlockedUsers() {
  const users = useBlockStore((s) => s.users)
  const isLoaded = useBlockStore((s) => s.isLoaded)
  const error = useBlockStore((s) => s.error)
  const fetchBlocked = useBlockStore((s) => s.fetchBlocked)
  const unblockUser = useBlockStore((s) => s.unblockUser)

  const [pendingId, setPendingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    fetchBlocked()
  }, [fetchBlocked])

  async function handleUnblock(userId: string) {
    setPendingId(userId)
    setActionError('')

    try {
      await unblockUser(userId)
    } catch (err) {
      setActionError(getApiError(err).message)
    } finally {
      setPendingId(null)
    }
  }

  return (
    <section className={styles.card} aria-labelledby="blocked-users-title">
      <h2 id="blocked-users-title" className={styles.title}>
        Blocked users
      </h2>
      <p className={styles.hint}>
        People you block can't reach you by direct message. They aren't told that you blocked them.
      </p>

      {!isLoaded && !error && <p className={styles.status}>Loading...</p>}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {actionError && (
        <p className={styles.error} role="alert">
          {actionError}
        </p>
      )}

      {isLoaded && users.length === 0 && <p className={styles.status}>You haven't blocked anyone.</p>}

      {users.length > 0 && (
        <ul className={styles.list}>
          {users.map((user) => (
            <li key={user.userId} className={styles.row}>
              <div className={styles.person}>
                <Avatar name={user.displayName} src={user.avatar} size="md" />
                <div className={styles.text}>
                  <p className={styles.name}>{user.displayName}</p>
                  <p className={styles.username}>@{user.username}</p>
                </div>
              </div>
              <button
                type="button"
                className={styles.unblock}
                disabled={pendingId === user.userId}
                onClick={() => handleUnblock(user.userId)}
              >
                Unblock
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}