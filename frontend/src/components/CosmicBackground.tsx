import styles from '../styles/components/CosmicBackground.module.css'

// Faint galaxy behind every page. It sits under all content and ignores clicks.
export default function CosmicBackground() {
  return <div className={styles.cosmos} aria-hidden="true" />
}