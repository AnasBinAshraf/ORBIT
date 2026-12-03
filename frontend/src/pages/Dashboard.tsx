import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import CreateCommunityForm from '../components/CreateCommunityForm'
import JoinCommunityForm from '../components/JoinCommunityForm'
import MessageRequests from '../components/MessageRequests'
import OrbitLogo from '../components/OrbitLogo'
import UserSearch from '../components/UserSearch'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import { useConversationStore } from '../store/conversation.store'
import styles from '../styles/Dashboard.module.css'
import UnreadBadge from '../components/UnreadBadge'
import NotificationBell from '../components/NotificationBell'
import Avatar from '../components/Avatar'
import InstallButton from '../components/InstallButton'
type FormMode = 'create' | 'join' | null

function FleurIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1C9 5 9 10 12 14c3-4 3-9 0-13Z" />
      <path d="M3 8c-2 4 1 8 6 7-2-2-4-4-6-7Z" />
      <path d="M21 8c2 4-1 8-6 7 2-2 4-4 6-7Z" />
      <rect x="6" y="16" width="12" height="2" rx="1" />
      <path d="M12 18v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function PlusCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7v10M7 12h10" />
    </svg>
  )
}

function unreadLabel(count: number) {
  return `${count} unread ${count === 1 ? 'message' : 'messages'}`
}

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
          <div className={styles.logo}>
            <OrbitLogo size="md" crown />
          </div>
          <p className={styles.greeting}>Welcome back,</p>
          <h1 className={styles.name}>{user?.displayName}</h1>
          <span className={styles.nameRule} aria-hidden="true" />
        </div>
        <div className={styles.headerTools}>
           <InstallButton />
          <div className={styles.toolPill}>
            <Link
              to={`/users/${user?._id}`}
              className={styles.profileLink}
              aria-label="Your profile"
            >
              <Avatar name={user?.displayName ?? ''} src={user?.avatar} size="md" />
            </Link>
            <Link to="/settings" className={styles.settingsLink}>
              Settings
            </Link>
            <NotificationBell />
          </div>
          <div className={styles.logoutAction}>
            <Button type="button" variant="ghost" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </div>
      </header>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            <FleurIcon className={styles.titleIcon} />
            Your communities
            <FleurIcon className={styles.titleIcon} />
          </h2>
          {mode === null && (
            <div className={styles.sectionActions}>
              <div className={styles.joinAction}>
                <Button type="button" variant="ghost" onClick={() => setMode('join')}>
                  <span className={styles.btnContent}>
                    <FleurIcon className={styles.btnIcon} />
                    Join
                    <FleurIcon className={styles.btnIcon} />
                  </span>
                </Button>
              </div>
              <div className={styles.plaque}>
                <Button type="button" onClick={() => setMode('create')}>
                  <span className={styles.plaqueContent}>
                    <PlusCircleIcon className={styles.plaqueIcon} />
                    New community
                  </span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {mode === 'create' && <CreateCommunityForm onClose={closeForm} />}
        {mode === 'join' && <JoinCommunityForm onClose={closeForm} />}

        {isLoading && communities.length === 0 && (
          <p className={styles.status}>Loading your communities…</p>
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
                <span className={styles.cardBadge}>
                  <UnreadBadge count={community.unreadCount} />
                </span>
                <span className={styles.cardAvatar}>
                  <Avatar name={community.name} src={community.icon} size="lg" />
                </span>
                <h3 className={styles.cardName}>{community.name}</h3>
                {community.description && (
                  <p className={styles.cardDescription}>{community.description}</p>
                )}
                <span className={styles.roleRibbon}>{community.role}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {incomingRequests.length > 0 && <MessageRequests requests={incomingRequests} />}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            <FleurIcon className={styles.titleIcon} />
            Direct messages
            <FleurIcon className={styles.titleIcon} />
          </h2>
        </div>

        <UserSearch />

        {conversationsLoading && conversations.length === 0 && (
          <p className={styles.status}>Loading your conversations…</p>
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
                        aria-label={unreadLabel(conversation.unreadCount)}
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