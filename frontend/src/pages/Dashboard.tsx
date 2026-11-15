import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import CreateCommunityForm from '../components/CreateCommunityForm'
import JoinCommunityForm from '../components/JoinCommunityForm'
import MessageRequests from '../components/MessageRequests'
import UserSearch from '../components/UserSearch'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import { useConversationStore } from '../store/conversation.store'
import styles from '../styles/Dashboard.module.css'
import UnreadBadge from '../components/UnreadBadge'
import NotificationBell from '../components/NotificationBell'
import Avatar from '../components/Avatar'

type FormMode = 'create' | 'join' | null

export default function Dashboard() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const communities = useCommunityStore((s) => s.communities)
  const isLoading = useCommunityStore((s) => s.isLoading)
  const error = useCommunityStore((s) => s.error)
  const fetchCommunities = useCommunityStore((s) => s.fetchCommunities)

  const conversations = useConversationStore((s) => s.conversations)
  const conversationsLoading = useConversationStore((s) => s.isLoading)
  const conversationsError = useConversationStore((s) => s.error)
  const fetchConversations = useConversationStore((s) => s.fetchConversations)

  const [mode, setMode] = useState<FormMode>(null)

  const incomingRequests = conversations.filter((c) => c.status === 'pending' && !c.requestedByMe)
  const chats = conversations.filter((c) => c.status !== 'pending' || c.requestedByMe)

  useEffect(() => {
    fetchCommunities()
    fetchConversations()
  }, [fetchCommunities, fetchConversations])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  function closeForm() {
    setMode(null)
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.welcome}>
          <p className={styles.brand}>ORBIT</p>
          <p className={styles.greeting}>Welcome back,</p>
          <h1 className={styles.name}>{user?.displayName}</h1>
        </div>
        <div className={styles.headerTools}>
          <Link to={`/users/${user?._id}`} className={styles.profileLink} aria-label="Your profile">
            <Avatar name={user?.displayName ?? ''} src={user?.avatar} size="md" />
          </Link>
          <Link to="/settings" className={styles.settingsLink}>
            <svg
              className={styles.settingsIcon}
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
            Settings
          </Link>
          <NotificationBell />
          <div className={styles.headerAction}>
            <Button type="button" variant="ghost" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </div>
      </header>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Your communities</h2>
          {mode === null && (
            <div className={styles.sectionActions}>
              <div className={styles.sectionAction}>
                <Button type="button" variant="ghost" onClick={() => setMode('join')}>
                  Join
                </Button>
              </div>
              <div className={styles.sectionAction}>
                <Button type="button" onClick={() => setMode('create')}>
                  + New community
                </Button>
              </div>
            </div>
          )}
        </div>

        {mode === 'create' && <CreateCommunityForm onClose={closeForm} />}
        {mode === 'join' && <JoinCommunityForm onClose={closeForm} />}

        {isLoading && communities.length === 0 && (
          <p className={styles.status}>Loading your communities...</p>
        )}

        {error && (
          <div className={styles.errorBox} role="alert">
            <p>{error}</p>
            <div className={styles.headerAction}>
              <Button type="button" variant="ghost" onClick={fetchCommunities}>
                Try again
              </Button>
            </div>
          </div>
        )}

        {!isLoading && !error && communities.length === 0 && (
          <p className={styles.status}>You haven't joined any communities yet.</p>
        )}

        <ul className={styles.grid}>
          {communities.map((community) => (
            <li key={community._id} className={styles.card}>
              <Link to={`/communities/${community._id}`} className={styles.cardLink}>
                <div className={styles.cardTop}>
                  <div className={styles.cardTitle}>
                    <Avatar name={community.name} src={community.icon} size="md" />
                    <h3 className={styles.cardName}>{community.name}</h3>
                  </div>
                  <div className={styles.cardMeta}>
                    <UnreadBadge count={community.unreadCount} />
                    <span className={styles.role}>{community.role}</span>
                  </div>
                </div>
                {community.description && (
                  <p className={styles.cardDescription}>{community.description}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {incomingRequests.length > 0 && <MessageRequests requests={incomingRequests} />}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={`${styles.sectionTitle} ${styles.sectionLabel}`}>Direct messages</h2>
        </div>

        <UserSearch />

        {conversationsLoading && conversations.length === 0 && (
          <p className={styles.status}>Loading your conversations...</p>
        )}

        {conversationsError && (
          <div className={styles.errorBox} role="alert">
            <p>{conversationsError}</p>
            <div className={styles.headerAction}>
              <Button type="button" variant="ghost" onClick={fetchConversations}>
                Try again
              </Button>
            </div>
          </div>
        )}

        {!conversationsLoading && !conversationsError && chats.length === 0 && (
          <p className={styles.status}>
            No conversations yet. Search for someone above, or message a member from a community.
          </p>
        )}

        {chats.length > 0 && (
          <ul className={styles.dmList}>
            {chats.map((conversation) => (
              <li key={conversation._id} className={styles.dmItem}>
                <Link to={`/dms/${conversation._id}`} className={styles.dmLink}>
                  <div className={styles.cardTitle}>
                    <Avatar
                      name={conversation.user?.displayName ?? 'Deleted user'}
                      src={conversation.user?.avatar}
                      size="md"
                    />
                    <h3 className={styles.dmName}>
                      {conversation.user?.displayName ?? 'Deleted user'}
                    </h3>
                  </div>
                  <div className={styles.cardMeta}>
                    {conversation.status === 'pending' && (
                      <span className={styles.role}>Request sent</span>
                    )}
                    {conversation.blockedByMe && <span className={styles.role}>Blocked</span>}
                    {conversation.unreadCount > 0 && (
                      <span
                        className={styles.unread}
                        aria-label={`${conversation.unreadCount} unread messages`}
                      >
                        {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                      </span>
                    )}
                    {conversation.user && (
                      <span className={styles.username}>@{conversation.user.username}</span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}