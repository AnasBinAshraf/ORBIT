import { useId } from 'react'
import styles from '../styles/components/OrbitLogo.module.css'

type LogoSize = 'sm' | 'md' | 'lg'

interface OrbitLogoProps {
  size?: LogoSize
  /** The logo no longer has a crown. Kept so existing callers still compile. */
  crown?: boolean
  /** Draws the orbit ring and fades the letters in (used on the front page). */
  animated?: boolean
  /** Set to false to hide the orbit rings and show only the letters (navbar logo). */
  showRing?: boolean
    /** Adds depth: extruded letters, a soft shadow and a slow light sweep. */
  dimensional?: boolean
}

// Orbit ring: centre, radii and tilt
const RING_X = 260
const RING_Y = 122
const RING_RX = 170
const RING_RY = 68
const TILT = -26

// The letters are drawn as outlines (Latin Modern Roman, GUST Font License), so the logo
// looks the same everywhere and does not depend on a web font.
// The R has a hand drawn swash that sweeps under the B.
const LETTERS_X = 91.1
const BASELINE = 150
const GLYPHS = [
  { char: 'O', x: 0, d: 'M59.2 -29.9C59.2 -48 46.3 -61.5 31.7 -61.5C16.7 -61.5 4 -47.8 4 -29.9C4 -12.1 16.9 1.4 31.6 1.4C46.6 1.4 59.2 -12.3 59.2 -29.9ZM52.5 -31.1C52.5 -9.9 41.4 -0.2 31.7 -0.2C21.6 -0.2 10.7 -10.2 10.7 -31.1C10.7 -51.8 22.7 -59.9 31.6 -59.9C40.9 -59.9 52.5 -51.6 52.5 -31.1Z' },
  { char: 'R', x: 80.4, d: 'M60 -7.4C60 -7.9 60 -8.5 59.2 -8.5C58.5 -8.5 58.4 -8 58.4 -7.7C58 -1.9 55.4 0 52.7 0C47.9 0 47.3 -5.5 46.8 -10.9C46.6 -12.8 46.4 -14.1 46.2 -16C45.7 -20.4 45 -26.8 34.5 -30C42.9 -31.7 49.9 -37.3 49.9 -44.4C49.9 -52.6 40.6 -60.1 28.2 -60.1H4.6V-57.8C10.6 -57.8 11.6 -57.8 11.6 -53.9V-6.2C11.6 -2.3 10.6 -2.3 4.6 -2.3V0C7.1 -0.2 11.7 -0.2 14.4 -0.2C17.2 -0.2 21.7 -0.2 24.3 0V-2.3C18.2 -2.3 17.2 -2.3 17.2 -6.2V-29.4H27.5C32.6 -29.4 35.4 -27.4 36.6 -26.2C40.1 -22.8 40.1 -20.4 40.1 -14.4C40.1 -8.5 40.1 -5.5 42.8 -2.6C46.1 1.1 50.6 1.4 52.5 1.4C59 1.4 60 -5.9 60 -7.4ZM43.2 -44.4C43.2 -33 33.9 -30.8 27.3 -30.8H17.2V-54.4C17.2 -57.4 17.4 -57.8 20.9 -57.8H27.4C34.7 -57.8 43.2 -55.3 43.2 -44.4Z' },
  { char: 'B', x: 157.2, d: 'M53.4 -16C53.4 -23.9 46.2 -30.7 36.8 -31.3C45.2 -33 51.1 -38.6 51.1 -45.3C51.1 -52.6 43.9 -60.1 32.6 -60.1H4.6V-57.8C10.6 -57.8 11.6 -57.8 11.6 -53.9V-6.2C11.6 -2.3 10.6 -2.3 4.6 -2.3V0H34.8C46.1 0 53.4 -8 53.4 -16ZM44.7 -45.3C44.7 -38.6 39.3 -31.9 29.8 -31.9H17.2V-54.4C17.2 -57.4 17.3 -57.8 20.9 -57.8H32.1C40.8 -57.8 44.7 -50.8 44.7 -45.3ZM46.9 -16.1C46.9 -9.7 41.9 -2.3 32.3 -2.3H20.9C17.3 -2.3 17.2 -2.7 17.2 -5.7V-30.5H33.4C42.5 -30.5 46.9 -22.5 46.9 -16.1Z' },
  { char: 'I', x: 231.8, d: 'M24.7 0V-2.3C18.4 -2.3 17.3 -2.3 17.3 -6.2V-53.9C17.3 -57.8 18.4 -57.8 24.7 -57.8V-60.1C21.9 -59.9 17.4 -59.9 14.4 -59.9C11.4 -59.9 7 -59.9 4.1 -60.1V-57.8C10.5 -57.8 11.5 -57.8 11.5 -53.9V-6.2C11.5 -2.3 10.5 -2.3 4.1 -2.3V0C7 -0.2 11.4 -0.2 14.4 -0.2C17.4 -0.2 21.9 -0.2 24.7 0Z' },
  { char: 'T', x: 277.6, d: 'M56.2 -40.4 54.7 -59.8H4L2.5 -40.4H4C5.2 -55 6.4 -57.6 20 -57.6C21.6 -57.6 24.1 -57.6 24.8 -57.5C26.5 -57.2 26.5 -56.1 26.5 -54.1V-6.4C26.5 -3.3 26.2 -2.3 18.9 -2.3H16.5V0L29.4 -0.2L42.3 0V-2.3H39.9C32.6 -2.3 32.3 -3.3 32.3 -6.4V-54.1C32.3 -56.1 32.3 -57.1 33.9 -57.5C34.6 -57.6 37.1 -57.6 38.7 -57.6C52.2 -57.6 53.5 -55 54.6 -40.4Z' },
]
const SWASH =
  'M129.4 1.8 C151.4 10 181.4 13.5 211.4 7.5 C224.4 4.8 232.4 -1 228.4 -4.2 C226.4 -5.8 223.4 -5.3 224.4 -3.4 C225.4 -1.5 219.4 3.6 209.4 5.6 C181.4 11 151.4 8.2 129.4 3.4 Z'
// Dark gold layers stacked behind the letters, farthest first
const EXTRUSION = ['#3a2614', '#473019', '#54391f', '#624426', '#70502d', '#7f5c35', '#8f6a3e']

function LetterShapes() {
  return (
    <>
      {GLYPHS.map((glyph) => (
        <g key={glyph.char}>
          <path d={glyph.d} transform={`translate(${glyph.x} 0)`} />
          {glyph.char === 'R' && <path d={SWASH} />}
        </g>
      ))}
    </>
  )
}

function sparkle(x: number, y: number, rx: number, ry: number) {
  return `M${x} ${y - ry} Q${x} ${y} ${x + rx} ${y} Q${x} ${y} ${x} ${y + ry} Q${x} ${y} ${x - rx} ${y} Q${x} ${y} ${x} ${y - ry} Z`
}

export default function OrbitLogo({
  size = 'md',
  animated = false,
  showRing = true,
  dimensional = false,
}: OrbitLogoProps) {
  // useId returns ids with colons, which break url(#...) references
  const uid = useId().replace(/:/g, '')
  const textGradient = `${uid}-text`
  const ringGradient = `${uid}-ring`
  const starGradient = `${uid}-star`
  const glow = `${uid}-glow`
  const starGlow = `${uid}-sg`
  const blur = `${uid}-blur`
  const sheenClip = `${uid}-sclip`
  const sheenGradient = `${uid}-sheen`

  // Both halves run clockwise: the top half (behind the letters) from left to right,
  // the bottom half (in front of the letters) from right to left
  const backArc = `M${RING_X - RING_RX} ${RING_Y} A${RING_RX} ${RING_RY} 0 0 1 ${RING_X + RING_RX} ${RING_Y}`
  const frontArc = `M${RING_X + RING_RX} ${RING_Y} A${RING_RX} ${RING_RY} 0 0 1 ${RING_X - RING_RX} ${RING_Y}`
  const tilt = `rotate(${TILT} ${RING_X} ${RING_Y})`

  return (
    <svg
       className={`${styles.logo} ${styles[size]} ${dimensional ? styles.dimensional : ''}`}
      viewBox="0 0 520 240"
      role="img"
      aria-label="Orbit"
    >
              {dimensional && (
          <>
            <filter id={blur} x="-20%" y="-400%" width="140%" height="900%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
            <linearGradient id={sheenGradient} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={sheenClip}>
              {GLYPHS.map((glyph) => (
                <path
                  key={glyph.char}
                  d={glyph.d}
                  transform={`translate(${LETTERS_X + glyph.x} ${BASELINE})`}
                />
              ))}
              <path d={SWASH} transform={`translate(${LETTERS_X} ${BASELINE})`} />
            </clipPath>
          </>
        )}

      <defs>
        <linearGradient id={textGradient} gradientUnits="userSpaceOnUse" x1="0" y1="-62" x2="0" y2="2">
          <stop offset="0" stopColor="#fcf3e0" />
          <stop offset="0.5" stopColor="#eed8b6" />
          <stop offset="1" stopColor="#c9a67c" />
        </linearGradient>
        {/* the ring is brightest at its two tips, like a light trail */}
        <linearGradient id={ringGradient} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff4d8" stopOpacity="0.95" />
          <stop offset="0.28" stopColor="#f3dfb4" stopOpacity="0.4" />
          <stop offset="0.55" stopColor="#f3dfb4" stopOpacity="0.2" />
          <stop offset="0.8" stopColor="#f6e6bd" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff8e4" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={starGradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8e6" />
          <stop offset="1" stopColor="#e8c98e" />
        </linearGradient>
        <filter id={glow} x="-10%" y="-60%" width="120%" height="220%">
          <feGaussianBlur stdDeviation="1.1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={starGlow} x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {showRing && (
        <>
          {/* A second, fainter ring behind everything */}
          <ellipse
            cx={RING_X + 6}
            cy={RING_Y + 4}
            rx={RING_RX + 16}
            ry={RING_RY + 30}
            transform={`rotate(-12 ${RING_X} ${RING_Y})`}
            fill="none"
            stroke="#f3dfb4"
            strokeOpacity="0.18"
            strokeWidth="0.6"
            className={animated ? styles.lateFade : undefined}
          />

          {/* Ring, top half: behind the letters */}
          <path
            d={backArc}
            transform={tilt}
            pathLength={1}
            className={animated ? styles.draw : undefined}
            fill="none"
            stroke={`url(#${ringGradient})`}
            strokeWidth="1.1"
            filter={`url(#${glow})`}
          />
          {animated && (
            <path
              d={backArc}
              transform={tilt}
              pathLength={1}
              className={styles.pen}
              fill="none"
              stroke="#fff6d6"
              strokeWidth="4"
              strokeLinecap="round"
              filter={`url(#${starGlow})`}
              aria-hidden="true"
            />
          )}
        </>
      )}
            {dimensional && (
        <g aria-hidden="true" className={animated ? styles.depthIn : undefined}>
          <ellipse cx="260" cy="178" rx="150" ry="9" fill="#000000" opacity="0.4" filter={`url(#${blur})`} />
          <g transform={`translate(${LETTERS_X} ${BASELINE})`}>
            {EXTRUSION.map((fill, index) => {
              const depth = EXTRUSION.length - index
              return (
                <g key={fill} fill={fill} transform={`translate(${depth * 0.55} ${depth * 0.8})`}>
                  <LetterShapes />
                </g>
              )
            })}
          </g>
        </g>
      )}

      {/* Letters */}
      <g
        transform={`translate(${LETTERS_X} ${BASELINE})`}
        fill={`url(#${textGradient})`}
        stroke={`url(#${textGradient})`}
        strokeWidth="0.5"
        strokeLinejoin="round"
      >
        {GLYPHS.map((glyph, index) => (
          <g
            key={glyph.char}
            className={animated ? styles.letter : undefined}
            style={animated ? { animationDelay: `${1.1 + index * 0.12}s` } : undefined}
          >
            <path d={glyph.d} transform={`translate(${glyph.x} 0)`} />
            {glyph.char === 'R' && <path d={SWASH} />}
          </g>
        ))}
      </g>
            {dimensional && (
        <g aria-hidden="true" className={animated ? styles.depthIn : undefined}>
          <g
            transform={`translate(${LETTERS_X - 0.4} ${BASELINE - 0.5})`}
            fill="none"
            stroke="#fffaf0"
            strokeOpacity="0.5"
            strokeWidth="0.5"
          >
            <LetterShapes />
          </g>
          <g clipPath={`url(#${sheenClip})`}>
            <rect className={styles.sheen} x="40" y="60" width="60" height="120" fill={`url(#${sheenGradient})`} />
          </g>
        </g>
      )}

      {showRing && (
        <>
          {/* Ring, bottom half: in front of the letters */}
          <path
            d={frontArc}
            transform={tilt}
            pathLength={1}
            className={animated ? styles.draw : undefined}
            fill="none"
            stroke={`url(#${ringGradient})`}
            strokeWidth="1.4"
            filter={`url(#${glow})`}
          />
          {animated && (
            <path
              d={frontArc}
              transform={tilt}
              pathLength={1}
              className={styles.pen}
              fill="none"
              stroke="#fff6d6"
              strokeWidth="4"
              strokeLinecap="round"
              filter={`url(#${starGlow})`}
              aria-hidden="true"
            />
          )}
        </>
      )}

      {/* Four pointed stars and fine lines around the letters */}
      <g className={animated ? styles.lateFade : undefined}>
        <g stroke="#f3dfb4" strokeWidth="0.6" strokeOpacity="0.45">
          <path d="M40 122 L96 122" />
          <path d="M424 122 L480 122" />
        </g>
        <g fill={`url(#${starGradient})`} filter={`url(#${starGlow})`}>
          <path className={styles.twinkle} d={sparkle(260, 24, 10, 24)} />
          <path className={styles.twinkleLate} d={sparkle(260, 218, 10, 24)} />
          <path className={styles.twinkle} d={sparkle(24, 122, 9, 9)} />
          <path className={styles.twinkleLate} d={sparkle(496, 122, 9, 9)} />
        </g>
      </g>
    </svg>
  )
}