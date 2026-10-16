import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import UnreadBadge from './UnreadBadge'
import { useNotificationStore } from '../store/notification.store'
import { timeAgo } from '../utils/timeAgo'
import type { AppNotification } from '../types/notification'
import styles from '../styles/components/NotificationBell.module.css'

export default function NotificationBell() {
  const navigate = useNavigate()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  const notifications = useNotificationStore((s) => s.notifications)
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const hasMore = useNotificationStore((s) => s.hasMore)
  const isLoading = useNotificationStore((s) => s.isLoading)
  const isLoadingMore = useNotificationStore((s) => s.isLoadingMore)
  const error = useNotificationStore((s) => s.error)
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications)
  const fetchMore = useNotificationStore((s) => s.fetchMore)
  const markRead = useNotificationStore((s) => s.markRead)
  const markAllRead = useNotificationStore((s) => s.markAllRead)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function handleSelect(notification: AppNotification) {
    markRead(notification._id)
    setOpen(false)

    // The channel or community may have been deleted since.
    if (notification.community && notification.channel) {
      navigate(
        `/communities/${notification.community._id}/channels/${notification.channel._id}`,
      )
    }
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Notifications"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        <span className={styles.badgeSlot}>
          <UnreadBadge count={unreadCount} label="unread notifications" />
        </span>
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.title}>Notifications</h2>
            <button
              type="button"
              className={styles.markAll}
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              Mark all read
            </button>
          </div>

          {isLoading && notifications.length === 0 && (
            <p className={styles.status}>Loading...</p>
          )}

          {error && (
            <div className={styles.status} role="alert">
              <p className={styles.error}>{error}</p>
              <button type="button" className={styles.markAll} onClick={fetchNotifications}>
                Try again
              </button>
            </div>
          )}

          {!isLoading && !error && notifications.length === 0 && (
            <p className={styles.status}>You're all caught up.</p>
          )}

          <ul className={styles.list}>
            {notifications.map((notification) => (
              <li key={notification._id}>
                <button
                  type="button"
                  className={styles.item}
                  onClick={() => handleSelect(notification)}
                >
                  <span
                    className={notification.readAt ? styles.dotRead : styles.dot}
                    aria-hidden="true"
                  />
                  <span className={styles.body}>
                    <span className={styles.text}>
                      <strong>{notification.actor?.displayName ?? 'Someone'}</strong> mentioned
                      you in{' '}
                      {notification.channel ? `#${notification.channel.name}` : 'a deleted channel'}
                    </span>
                    <span className={styles.meta}>
                      {notification.community?.name ?? 'Unavailable'} ·{' '}
                      {timeAgo(notification.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {hasMore && (
            <button
              type="button"
              className={styles.more}
              onClick={fetchMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? 'Loading...' : 'Load older'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}