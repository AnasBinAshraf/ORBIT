import { useEffect, useState } from 'react'
import CreateCommunityForm from '../components/CreateCommunityForm'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import styles from '../styles/Dashboard.module.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const communities = useCommunityStore((s) => s.communities)
  const isLoading = useCommunityStore((s) => s.isLoading)
  const error = useCommunityStore((s) => s.error)
  const fetchCommunities = useCommunityStore((s) => s.fetchCommunities)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    fetchCommunities()
  }, [fetchCommunities])

  function handleLogout() {
    logout()
    navigate('/login')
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
          {!showForm && (
            <div className={styles.sectionAction}>
              <Button type="button" onClick={() => setShowForm(true)}>
                New community
              </Button>
            </div>
          )}
        </div>

        {showForm && <CreateCommunityForm onClose={() => setShowForm(false)} />}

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
          <p className={styles.status}>
            You haven't joined any communities yet.
          </p>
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