import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { useAuthStore } from '../store/auth.store'
import styles from '../styles/Dashboard.module.css'

export default function Dashboard() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.greeting}>Welcome back,</p>
        <h1 className={styles.name}>{user?.displayName}</h1>
        <p className={styles.meta}>@{user?.username}</p>
        <Button type="button" variant="ghost" onClick={handleLogout}>
          Log out
        </Button>
      </div>
    </main>
  )
}