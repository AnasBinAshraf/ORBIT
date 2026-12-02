
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { Location } from 'react-router-dom'
import OrbitLogo from './OrbitLogo'
import { PageTransitionContext } from '../hooks/usePageTransition'
import styles from '../styles/components/PageTransition.module.css'

const DURATION = 1100
const SLIDE = 900
const FADE = 300
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'
const SLIDE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'
const LOGO_SELECTOR = '[data-orbit-logo]'
const SAMPLES = 60

type Direction = 'forward' | 'back'
type PageKind = 'landing' | 'auth' | 'dashboard'
type TransitionStyle = 'cube' | 'slide'

interface ActiveTransition {
  from: Location
  style: TransitionStyle
  dir: Direction
  reduced: boolean
}

function pageKind(pathname: string): PageKind | null {
  if (pathname === '/') return 'landing'
  if (pathname === '/login' || pathname === '/register') return 'auth'
  if (pathname === '/dashboard') return 'dashboard'
  return null
}

function getTransition(
  from: Location,
  to: Location,
): ActiveTransition | null {
  const a = pageKind(from.pathname)
  const b = pageKind(to.pathname)

  if (!a || !b || a === b) return null
  if (a === 'dashboard') return null

  return {
    from,
    style: b === 'dashboard' ? 'slide' : 'cube',
    dir: a === 'landing' ? 'forward' : 'back',
    reduced: window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches,
  }
}

function planCurve(
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  vw: number,
  vh: number,
) {
  const dx = ex - sx
  const dy = ey - sy
  const len = Math.hypot(dx, dy)

  let nx = len > 1 ? dy / len : 1
  let ny = len > 1 ? -dx / len : 0

  if (ny > 0) {
    nx = -nx
    ny = -ny
  }

  const mx = (sx + ex) / 2
  const my = (sy + ey) / 2
  let bulge = Math.min(220, Math.max(70, len * 0.28))

  for (let i = 0; i < 8; i += 1) {
    const px = mx + nx * bulge
    const py = my + ny * bulge

    if (px > 24 && px < vw - 24 && py > 24 && py < vh - 24) {
      break
    }

    bulge *= 0.75
  }

  const cx = mx + nx * bulge * 2
  const cy = my + ny * bulge * 2

  return (s: number) => {
    const u = 1 - s

    return {
      x: u * u * sx + 2 * u * s * cx + s * s * ex,
      y: u * u * sy + 2 * u * s * cy + s * s * ey,
    }
  }
}

interface PageTransitionProps {
  children: (location: Location) => ReactNode
}

export default function PageTransition({
  children,
}: PageTransitionProps) {
  const location = useLocation()

  const [shown, setShown] = useState(location)
  const [transition, setTransition] =
    useState<ActiveTransition | null>(null)

  if (location.key !== shown.key) {
    setShown(location)

    if (location.pathname !== shown.pathname) {
      setTransition(getTransition(shown, location))
    }
  }

  const viewportRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const outRef = useRef<HTMLDivElement>(null)
  const inRef = useRef<HTMLDivElement>(null)
  const flyerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!transition) return

    const viewport = viewportRef.current
    const stage = stageRef.current
    const outFace = outRef.current
    const inFace = inRef.current

    if (!viewport || !stage || !outFace || !inFace) return

    const animations: Animation[] = []
    const hiddenLogos: HTMLElement[] = []

    let cancelled = false

    const noop = () => {}

    function showLogos() {
      hiddenLogos.forEach((el) => {
        el.style.visibility = ''
      })

      hiddenLogos.length = 0
    }

    function finish() {
      if (!cancelled) {
        setTransition(null)
      }
    }

    if (transition.reduced) {
      const options: KeyframeAnimationOptions = {
        duration: FADE,
        easing: 'ease',
        fill: 'forwards',
      }

      const fadeOut = outFace.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        options,
      )

      const fadeIn = inFace.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        options,
      )

      animations.push(fadeOut, fadeIn)
      fadeIn.finished.then(finish, noop)

    } else if (transition.style === 'slide') {
      // Old login/signup page fades away quickly.
      const fadeOut = outFace.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        {
          duration: FADE,
          easing: 'ease-out',
          fill: 'forwards',
        },
      )

      animations.push(fadeOut)

      // Dashboard smoothly glides upward.
      const slideIn = inFace.animate(
        [
          { transform: 'translate3d(0, 100%, 0)' },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: SLIDE,
          easing: SLIDE_EASE,
          fill: 'forwards',
        },
      )

      animations.push(slideIn)
      slideIn.finished.then(finish, noop)

    } else {
      const width = viewport.clientWidth
      const height = viewport.clientHeight
      const half = width / 2

      viewport.style.setProperty('--half', `${half}px`)
      viewport.style.setProperty(
        '--persp',
        `${Math.round(Math.max(width, height) * 1.6)}px`,
      )

      const sign = transition.dir === 'forward' ? 1 : -1

      viewport.style.setProperty('--in-angle', `${-sign * 90}deg`)

      const outLogo =
        outFace.querySelector<HTMLElement>(LOGO_SELECTOR)

      const inLogo =
        inFace.querySelector<HTMLElement>(LOGO_SELECTOR)

      let from: DOMRect | null = null
      let to: DOMRect | null = null

      if (outLogo && inLogo) {
        const parts = [stage, outFace, inFace]

        parts.forEach((el) => {
          el.style.transform = 'none'
        })

        from = outLogo.getBoundingClientRect()
        to = inLogo.getBoundingClientRect()

        parts.forEach((el) => {
          el.style.transform = ''
        })
      }

      const stageAnim = stage.animate(
        [
          { transform: `translateZ(${-half}px) rotateY(0deg)` },
          {
            transform: `translateZ(${-half}px) rotateY(${sign * 90}deg)`,
          },
        ],
        {
          duration: DURATION,
          easing: EASE,
          fill: 'forwards',
        },
      )

      animations.push(stageAnim)

      const flyer = flyerRef.current

      if (
        outLogo &&
        inLogo &&
        from &&
        to &&
        flyer &&
        from.width > 0
      ) {
        const pointAt = planCurve(
          from.left + from.width / 2,
          from.top + from.height / 2,
          to.left + to.width / 2,
          to.top + to.height / 2,
          width,
          height,
        )

        const scaleEnd = to.width / from.width

        flyer.style.width = `${from.width}px`
        flyer.style.height = `${from.height}px`

        const frames: Keyframe[] = []

        for (let i = 0; i <= SAMPLES; i += 1) {
          const s = i / SAMPLES
          const point = pointAt(s)
          const bell = Math.sin(Math.PI * s)
          const scale = 1 + (scaleEnd - 1) * s

          frames.push({
            opacity: 1,
            transform:
              `translate(${point.x - from.width / 2}px, ${point.y - from.height / 2}px) ` +
              `perspective(1400px) rotateX(${bell * 14}deg) ` +
              `rotateY(${sign * bell * 40}deg) ` +
              `rotateZ(${-sign * bell * 6}deg) scale(${scale})`,
          })
        }

        outLogo.style.visibility = 'hidden'
        inLogo.style.visibility = 'hidden'

        hiddenLogos.push(outLogo, inLogo)

        const flyerAnim = flyer.animate(frames, {
          duration: DURATION,
          easing: EASE,
          fill: 'forwards',
        })

        animations.push(flyerAnim)

        stageAnim.finished.then(() => {
          if (cancelled) return

          showLogos()
          flyer.style.display = 'none'
          finish()
        }, noop)

      } else {
        stageAnim.finished.then(finish, noop)
      }
    }

    return () => {
      cancelled = true

      animations.forEach((animation) => {
        animation.cancel()
      })

      showLogos()
    }
  }, [transition])

  const active = transition !== null

  const mode = transition?.reduced
    ? 'fade'
    : transition?.style ?? 'cube'

  const showFlyer =
    transition !== null &&
    !transition.reduced &&
    transition.style === 'cube'

  return (
    <>
      <div
        ref={viewportRef}
        className={styles.viewport}
        data-active={active}
        data-mode={mode}
      >
        <div ref={stageRef} className={styles.stage}>
          {transition && (
            <div
              ref={outRef}
              className={`${styles.face} ${styles.faceOut}`}
              aria-hidden="true"
            >
              <PageTransitionContext.Provider value={true}>
                {children(transition.from)}
              </PageTransitionContext.Provider>
            </div>
          )}

          <div
            ref={inRef}
            className={`${styles.face} ${styles.faceIn}`}
          >
            <PageTransitionContext.Provider value={active}>
              {children(location)}
            </PageTransitionContext.Provider>
          </div>
        </div>
      </div>

      {showFlyer && (
        <div className={styles.overlay} aria-hidden="true">
          <div ref={flyerRef} className={styles.flyer}>
            <OrbitLogo size="lg" dimensional />
          </div>
        </div>
      )}
    </>
  )
}
