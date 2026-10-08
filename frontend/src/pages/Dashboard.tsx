import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import CreateCommunityForm from '../components/CreateCommunityForm'
import JoinCommunityForm from '../components/JoinCommunityForm'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import styles from '../styles/Dashboard.module.css'

type FormMode = 'create' | 'join' | null

export default function Dashboard() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const communities = useCommunityStore((s) => s.communities)
  const isLoading = useCommunityStore((s) => s.isLoading)
  const error = useCommunityStore((s) => s.error)
  const fetchCommunities = useCommunityStore((s) => s.fetchCommunities)

  const [mode, setMode] = useState<FormMode>(null)

  useEffect(() => {
    fetchCommunities()
  }, [fetchCommunities])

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
        <div>
          <p className={styles.greeting}>Welcome back,</p>
          <h1 className={styles.name}>{user?.displayName}</h1>
        </div>
        <div className={styles.headerAction}>
          <Button type="button" variant="ghost" onClick={handleLogout}>
            Log out
          </Button>
        </div>
      </header>

      <section>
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
                  New community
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

        <ul className={styles.list}>
          {communities.map((community) => (
            <li key={community._id} className={styles.card}>
              <Link to={`/communities/${community._id}`} className={styles.cardLink}>
                <div className={styles.cardTop}>
                  <h3 className={styles.cardName}>{community.name}</h3>
                  <span className={styles.role}>{community.role}</span>
                </div>
                {community.description && (
                  <p className={styles.cardDescription}>{community.description}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}