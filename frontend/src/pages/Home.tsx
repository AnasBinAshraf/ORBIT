
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import OrbitLogo from '../components/OrbitLogo'
import TiltLogo from '../components/TiltLogo'
import { useIsPageTransitioning } from '../hooks/usePageTransition'
import { useAuthStore } from '../store/auth.store'
import { preloadDashboard } from '../utils/preloadDashboard'
import styles from '../styles/Home.module.css'
import InstallButton from '../components/InstallButton'
export default function Home() {
  const navigate = useNavigate()

  const token = useAuthStore((s) => s.token)

  // The ring only draws itself when the page is opened directly,
  // not when it spins in during a page transition.
  const arrivedByTransition = useIsPageTransitioning()
  const [drawLogoIn] = useState(!arrivedByTransition)

  // Prepare the dashboard for logged-in users.
  useEffect(() => {
    if (token) void preloadDashboard()
  }, [token])

  return (
    <div className={styles.page}>
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.nebula} aria-hidden="true" />
      <div className={styles.stars} aria-hidden="true" />
      <div className={styles.goldStars} aria-hidden="true" />

      <header className={styles.header}>
        <div className={styles.left}>
          <Link to="/" className={styles.brand} aria-label="Orbit home">
            <OrbitLogo size="sm" showRing={false} />
          </Link>

          <nav className={styles.infoNav} aria-label="About Orbit">
            <Link to="/about" className={styles.infoLink}>
              About
            </Link>
            <Link to="/terms" className={styles.infoLink}>
              Terms &amp; Conditions
            </Link>
          </nav>
        </div>

        <nav className={styles.nav} aria-label="Account">
           <InstallButton />
          {token ? (
            <Link to="/dashboard" className={styles.solidLink}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={styles.ghostLink}>
                Log in
              </Link>
              <Link to="/register" className={styles.solidLink}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className={styles.main}>
        <div className={styles.logoSide} aria-hidden="true">
          <div className={styles.glow} />

          <div className={styles.bigLogo} data-orbit-logo="landing">
            <TiltLogo animated={drawLogoIn} />
          </div>
        </div>

        <div className={styles.textSide}>
          <h1 className={styles.heading}>
            Beyond Gaming. Into Community.
          </h1>

          <p className={styles.description}>
            ORBIT is more than just a gaming platform. It&rsquo;s a universe where gamers connect,
            build communities, discover new experiences, compete, and create friendships. Whether
            you&rsquo;re here to play, explore, or find your people, there&rsquo;s a place for you
            in ORBIT.
          </p>

          <div className={styles.cta}>
            <Button
              type="button"
              onClick={() => navigate(token ? '/dashboard' : '/login')}
            >
              Get started
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
