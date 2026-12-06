import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import NotificationItem from './NotificationItem'
import UnreadBadge from './UnreadBadge'
import { useAnchoredPopup } from '../hooks/useAnchoredPopup'
import { useOpenNotification } from '../hooks/useOpenNotification'
import { useNotificationStore } from '../store/notification.store'
import type { AppNotification } from '../types/notification'
import styles from '../styles/components/NotificationBell.module.css'

export default function NotificationBell() {
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const openNotification = useOpenNotification()

  const notifications = useNotificationStore((s) => s.notifications)
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const hasMore = useNotificationStore((s) => s.hasMore)
  const isLoading = useNotificationStore((s) => s.isLoading)
  const isLoadingMore = useNotificationStore((s) => s.isLoadingMore)
  const error = useNotificationStore((s) => s.error)
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications)
  const fetchMore = useNotificationStore((s) => s.fetchMore)
  const markAllRead = useNotificationStore((s) => s.markAllRead)

  // The panel is drawn on top of the whole page, so no parent can cut it off.
  const panelStyle = useAnchoredPopup({
    open,
    anchorRef: triggerRef,
    placement: 'below',
    align: 'end',
    preferredWidth: 380,
    preferredMaxHeight: 440,
  })

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function handleSelect(notification: AppNotification) {
    openNotification(notification)
    setOpen(false)
  }

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={triggerRef}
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

      {open &&
        panelStyle &&
        createPortal(
          <div
            className={styles.panel}
            ref={panelRef}
            style={panelStyle}
            role="region"
            aria-label="Notifications"
          >
            <div className={styles.panelHeader}>
              <h2 className={styles.title}>Notifications</h2>
              <button
                type="button"
                className={styles.markAll}
                onClick={markAllRead}
                disabled={unreadCount === 0}
              >
                Mark all as read
              </button>
            </div>

            {isLoading && notifications.length === 0 && (
              <p className={styles.status}>Loading…</p>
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
                  <NotificationItem notification={notification} onSelect={handleSelect} />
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
                {isLoadingMore ? 'Loading…' : 'Load older notifications'}
              </button>
            )}

            <Link to="/notifications" className={styles.viewAll} onClick={() => setOpen(false)}>
              View all notifications
            </Link>
          </div>,
          document.body,
        )}
    </div>
  )
}