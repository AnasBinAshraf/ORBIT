import OrbitLogo from '../components/OrbitLogo'
import styles from '../styles/Home.module.css'

export default function Home() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1 className={styles.title}>
          <OrbitLogo size="lg" crown />
        </h1>
        <p className={styles.subtitle}>Frontend is up and running.</p>
      </div>
    </main>
  )
}