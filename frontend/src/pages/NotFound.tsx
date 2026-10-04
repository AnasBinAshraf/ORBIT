import { Link } from 'react-router-dom'
import styles from '../styles/NotFound.module.css'

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>Page not found</h1>
        <Link to="/" className={styles.link}>
          Back to home
        </Link>
      </div>
    </main>
  )
}