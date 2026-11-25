import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import OrbitLogo from '../components/OrbitLogo'
import styles from '../styles/Home.module.css'
import { playSparkleFlight } from '../utils/sparkleFlight'

// The Enter button appears once the orbit has drawn itself
const READY_MS = 2400

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function Home() {
  const navigate = useNavigate()
  const logoRef = useRef<HTMLSpanElement>(null)
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    // Load the dashboard in the background so it opens instantly under the effect
    void import('./Dashboard')

    const timer = window.setTimeout(() => setReady(true), prefersReducedMotion() ? 0 : READY_MS)

    return () => window.clearTimeout(timer)
  }, [])

  function handleEnter() {
    if (leaving) return
    setLeaving(true)

    if (prefersReducedMotion()) {
      navigate('/dashboard')
      return
    }

    const box = logoRef.current?.getBoundingClientRect()

    // The effect has its own canvas on top of the page, so it keeps playing after this page is gone
    playSparkleFlight({
      origin: {
        x: box ? box.left + box.width / 2 : window.innerWidth / 2,
        y: box ? box.top + box.height / 2 : window.innerHeight / 2,
      },
      onCovered: () => navigate('/dashboard'),
    })
  }

  return (
    <main className={`${styles.page} ${leaving ? styles.leaving : ''}`}>
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.glow} aria-hidden="true" />

      <div className={styles.content}>
        <h1 className={styles.title}>
          <span ref={logoRef} className={styles.logo}>
            <OrbitLogo size="lg" animated />
          </span>
        </h1>
        <p className={styles.subtitle}>Where communities gather.</p>
        <div className={styles.enter}>
          {ready && (
            <Button type="button" onClick={handleEnter}>
              Enter
            </Button>
          )}
        </div>
      </div>
    </main>
  )
}