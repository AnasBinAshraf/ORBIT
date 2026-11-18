import { useEffect, useRef, useState } from 'react'
import { getSeenList } from '../services/channel.service'
import { socket } from '../services/socket'
import type { SeenList, SeenUser } from '../types/channel'
import Avatar from './Avatar'
import styles from '../styles/components/SeenBy.module.css'

interface SeenByProps {
  communityId: string
  channelId: string
  messageId: string
}

interface SeenEvent {
  channelId: string
  messageId: string
  user: SeenUser
}

export default function SeenBy({ communityId, channelId, messageId }: SeenByProps) {
  const [data, setData] = useState<SeenList>({ enabled: true, count: 0, users: [] })
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let ignore = false

    function load() {
      getSeenList(communityId, channelId, messageId)
        .then((list) => {
          if (!ignore) setData(list)
        })
        .catch(() => {})
    }

    function handleSeen(event: SeenEvent) {
      if (event.channelId !== channelId || event.messageId < messageId) return

      setData((current) =>
        current.users.some((u) => u.userId === event.user.userId)
          ? current
          : { ...current, count: current.count + 1, users: [...current.users, event.user] },
      )
    }

    load()

    socket.on('channel:seen', handleSeen)
    socket.on('connect', load)

    return () => {
      ignore = true
      socket.off('channel:seen', handleSeen)
      socket.off('connect', load)
    }
  }, [communityId, channelId, messageId])

  useEffect(() => {
    if (!open) return

    function handlePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  if (!data.enabled || data.count === 0) return null

  const hidden = data.count - data.users.length

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        Seen by {data.count}
      </button>

      {open && (
        <ul className={styles.menu} aria-label="People who have seen this message">
          {data.users.map((user) => {
            const name = user.displayName || user.username

            return (
              <li key={user.userId} className={styles.person}>
                <Avatar name={name} src={user.avatar} size="sm" />
                <span className={styles.name}>{name}</span>
              </li>
            )
          })}
          {hidden > 0 && <li className={styles.more}>and {hidden} more</li>}
        </ul>
      )}
    </div>
  )
}