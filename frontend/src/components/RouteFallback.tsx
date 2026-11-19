import styles from '../styles/components/RouteFallback.module.css'

export default function RouteFallback() {
  return (
    <div className={styles.fallback} role="status" aria-live="polite">
      Loading…
    </div>
  )
}