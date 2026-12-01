import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import OrbitLogo from '../components/OrbitLogo'
import styles from '../styles/Home.module.css'

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className={styles.page}>
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.nebula} aria-hidden="true" />
      <div className={styles.stars} aria-hidden="true" />
      <div className={styles.goldStars} aria-hidden="true" />

      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label="Orbit home">
          <OrbitLogo size="sm" showRing={false} />
        </Link>
        <nav className={styles.nav} aria-label="Account">
          <Link to="/login" className={styles.ghostLink}>
            Log in
          </Link>
          <Link to="/register" className={styles.solidLink}>
            Sign up
          </Link>
        </nav>
      </header>

      <main className={styles.main}>
        <div className={styles.logoSide} aria-hidden="true">
          <div className={styles.glow} />
          <div className={styles.bigLogo}>
            <OrbitLogo size="lg" animated />
          </div>
        </div>

        <div className={styles.textSide}>
          <h1 className={styles.heading}>Beyond Gaming. Into Community.</h1>
          <p className={styles.description}>
            ORBIT is more than just a gaming platform. It&rsquo;s a universe where gamers connect,
            build communities, discover new experiences, compete, and create friendships. Whether
            you&rsquo;re here to play, explore, or find your people, there&rsquo;s a place for you
            in ORBIT.
          </p>
          <div className={styles.cta}>
            <Button type="button" onClick={() => navigate('/login')}>
              Get started
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}