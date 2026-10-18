import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useActivityStore } from '../store/activity.store'
import Button from './Button'
import type { ActivityEntry, ActivityPerson } from '../types/activity'
import styles from '../styles/components/ActivityLog.module.css'

interface ActivityLogProps {
  communityId: string
}

function name(person: ActivityPerson | null) {
  return person ? person.displayName || person.username : 'Someone'
}

function describe(entry: ActivityEntry) {
  const actor = name(entry.actor)

  switch (entry.type) {
    case 'member_joined':
      return `${actor} joined the community`
    case 'member_left':
      return `${actor} left the community`
    case 'role_changed':
      return `${actor} changed ${name(entry.target)}'s role to ${entry.meta.role}`
    case 'ownership_transferred':
      return `${actor} transferred ownership to ${name(entry.target)}`
    case 'channel_created':
      return `${actor} created #${entry.meta.channelName}`
    case 'channel_deleted':
      return `${actor} deleted #${entry.meta.channelName}`
    case 'member_kicked':
      return `${actor} removed ${name(entry.target)} from the community`
    case 'member_banned':
      return `${actor} banned ${name(entry.target)}${entry.meta.reason ? `: ${entry.meta.reason}` : ''}`
    case 'member_unbanned':
      return `${actor} unbanned ${name(entry.target)}`
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function ActivityLog({ communityId }: ActivityLogProps) {
  const entries = useActivityStore((s) => s.entries)
  const storeCommunityId = useActivityStore((s) => s.communityId)
  const hasMore = useActivityStore((s) => s.hasMore)
  const isLoading = useActivityStore((s) => s.isLoading)
  const isLoadingOlder = useActivityStore((s) => s.isLoadingOlder)
  const error = useActivityStore((s) => s.error)
  const fetchActivity = useActivityStore((s) => s.fetchActivity)
  const loadOlder = useActivityStore((s) => s.loadOlder)

  useEffect(() => {
    fetchActivity(communityId)

    // The first connect is the initial one; any later connect is a reconnect.
    let isFirstConnect = !socket.connected

    function handleNew({ entry }: { entry: ActivityEntry }) {
      useActivityStore.getState().receiveNew(entry)
    }

    function handleConnect() {
      if (isFirstConnect) {
        isFirstConnect = false
        return
      }
      fetchActivity(communityId)
    }

    socket.on('activity:new', handleNew)
    socket.on('connect', handleConnect)

    return () => {
      socket.off('activity:new', handleNew)
      socket.off('connect', handleConnect)
    }
  }, [communityId, fetchActivity])

  const showLoading = isLoading || storeCommunityId !== communityId

  return (
    <section className={styles.log}>
      <header className={styles.header}>
        <h2 className={styles.title}>Activity</h2>
      </header>

      <div className={styles.body}>
        {showLoading && <p className={styles.status}>Loading activity...</p>}

        {!showLoading && error && (
          <div className={styles.error} role="alert">
            <p>{error}</p>
            <Button
              type="button"
              variant="ghost"
              onClick={() => (entries.length === 0 ? fetchActivity(communityId) : loadOlder())}
            >
              Try again
            </Button>
          </div>
        )}

        {!showLoading && !error && entries.length === 0 && (
          <p className={styles.status}>Nothing has happened yet.</p>
        )}

        {!showLoading && (
          <ul className={styles.list}>
            {entries.map((entry) => (
              <li key={entry._id} className={styles.entry}>
                <span className={styles.text}>{describe(entry)}</span>
                <time className={styles.time} dateTime={entry.createdAt}>
                  {formatDate(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}

        {!showLoading && hasMore && (
          <div className={styles.olderWrapper}>
            <Button type="button" variant="ghost" onClick={loadOlder} loading={isLoadingOlder}>
              Load older activity
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}