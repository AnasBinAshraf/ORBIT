import { Link } from 'react-router-dom'
import NotificationItem from '../components/NotificationItem'
import { useOpenNotification } from '../hooks/useOpenNotification'
import { useNotificationStore } from '../store/notification.store'
import { formatUnread } from '../utils/unread'
import styles from '../styles/NotificationsPage.module.css'

export default function NotificationsPage() {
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

  return (
    <main className={styles.page}>
      <Link to="/dashboard" className={styles.back}>
        ← Back to dashboard
      </Link>

      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Notifications</h1>
          <p className={styles.summary}>
            {unreadCount > 0 ? `${formatUnread(unreadCount)} unread` : 'Nothing new'}
          </p>
        </div>
        <button
          type="button"
          className={styles.markAll}
          onClick={markAllRead}
          disabled={unreadCount === 0}
        >
          Mark all as read
        </button>
      </header>

      {isLoading && notifications.length === 0 && (
        <p className={styles.status}>Loading your notifications…</p>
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

      {notifications.length > 0 && (
        <div className={styles.card}>
          <ul className={styles.list}>
            {notifications.map((notification) => (
              <li key={notification._id}>
                <NotificationItem notification={notification} onSelect={openNotification} />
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
        </div>
      )}
    </main>
  )
}