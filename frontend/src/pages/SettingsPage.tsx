import { Link } from 'react-router-dom'
import AvatarUploader from '../components/AvatarUploader'
import PasswordForm from '../components/PasswordForm'
import ProfileForm from '../components/ProfileForm'
import { useAuthStore } from '../store/auth.store'
import styles from '../styles/SettingsPage.module.css'
import BlockedUsers from '../components/BlockedUsers'
import ReceiptsSetting from '../components/ReceiptsSetting'
import NotificationsSetting from '../components/NotificationsSetting'
export default function SettingsPage() {
  const user = useAuthStore((s) => s.user)

  return (
    <main className={styles.page}>
      <Link to="/dashboard" className={styles.back}>
        ← Back to dashboard
      </Link>

      <header className={styles.header}>
        <h1 className={styles.title}>Account settings</h1>
        {user && (
          <p className={styles.account}>
            Signed in as @{user.username} · {user.email} ·{' '}
            <Link to={`/users/${user._id}`} className={styles.link}>
              View public profile
            </Link>
          </p>
        )}
      </header>

      <div className={styles.stack}>
        <AvatarUploader />
        <ProfileForm />
        <PasswordForm />
        <ReceiptsSetting />
        <NotificationsSetting />
        <BlockedUsers />
      </div>
    </main>
  )
}