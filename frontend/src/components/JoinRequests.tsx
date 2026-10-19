import { useEffect, useState } from 'react'
import {
  approveJoinRequest,
  getJoinRequests,
  rejectJoinRequest,
} from '../services/community.service'
import { socket } from '../services/socket'
import { getApiError } from '../utils/getApiError'
import Avatar from './Avatar'
import type { JoinRequestUser } from '../types/community'
import styles from '../styles/components/JoinRequests.module.css'

interface JoinRequestsProps {
  communityId: string
}

interface RequestEvent {
  communityId: string
  request: JoinRequestUser
}

interface ResolvedEvent {
  communityId: string
  userId: string
}

function getName(user: JoinRequestUser) {
  return user.displayName || user.username
}

export default function JoinRequests({ communityId }: JoinRequestsProps) {
  const [requests, setRequests] = useState<JoinRequestUser[]>([])
  const [error, setError] = useState('')
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getJoinRequests(communityId)
        if (!ignore) {
          setRequests(data)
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

  useEffect(() => {
    function add({ communityId: id, request }: RequestEvent) {
      if (id !== communityId) return
      setRequests((current) =>
        current.some((item) => item.userId === request.userId) ? current : [...current, request],
      )
    }

    function resolve({ communityId: id, userId }: ResolvedEvent) {
      if (id !== communityId) return
      setRequests((current) => current.filter((item) => item.userId !== userId))
    }

    function reload() {
      setAttempt((n) => n + 1)
    }

    socket.on('join-request:new', add)
    socket.on('join-request:resolved', resolve)
    socket.on('connect', reload)

    return () => {
      socket.off('join-request:new', add)
      socket.off('join-request:resolved', resolve)
      socket.off('connect', reload)
    }
  }, [communityId])

  async function decide(
    user: JoinRequestUser,
    action: (communityId: string, userId: string) => Promise<void>,
  ) {
    setError('')
    setPendingUserId(user.userId)

    try {
      await action(communityId, user.userId)
      setRequests((current) => current.filter((item) => item.userId !== user.userId))
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setPendingUserId(null)
    }
  }

  if (requests.length === 0 && !error) return null

  return (
    <section className={styles.section} aria-label="Join requests">
      <h3 className={styles.heading}>
        Join requests{requests.length > 0 && ` — ${requests.length}`}
      </h3>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <ul className={styles.list}>
        {requests.map((user) => (
          <li key={user.userId} className={styles.item}>
            <Avatar name={getName(user)} src={user.avatar} size="md" />
            <div className={styles.info}>
              <span className={styles.name}>{getName(user)}</span>
              <span className={styles.username}>@{user.username}</span>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.approve}
                disabled={pendingUserId === user.userId}
                onClick={() => decide(user, approveJoinRequest)}
              >
                Approve
              </button>
              <button
                type="button"
                className={styles.reject}
                disabled={pendingUserId === user.userId}
                onClick={() => decide(user, rejectJoinRequest)}
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}