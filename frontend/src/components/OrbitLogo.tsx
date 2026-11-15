import { useId } from 'react'
import styles from '../styles/components/OrbitLogo.module.css'

type LogoSize = 'sm' | 'md' | 'lg'

interface OrbitLogoProps {
  size?: LogoSize
  crown?: boolean
}

function sparkle(x: number, y: number, s: number) {
  return `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`
}

export default function OrbitLogo({ size = 'md', crown = false }: OrbitLogoProps) {
  // useId returns ids with colons, which break url(#...) references
  const uid = useId().replace(/:/g, '')
  const textGradient = `${uid}-text`
  const ringGradient = `${uid}-ring`
  const glow = `${uid}-glow`

  return (
    <svg
      className={`${styles.logo} ${styles[size]}`}
      viewBox="0 0 420 160"
      role="img"
      aria-label="Orbit"
    >
      <defs>
        <linearGradient id={textGradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbeab8" />
          <stop offset="0.5" stopColor="#e8c872" />
          <stop offset="1" stopColor="#b8913f" />
        </linearGradient>
        <linearGradient id={ringGradient} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#e8c872" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#f6dd9a" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <filter id={glow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Layer 1 (back): faint circles and cross lines */}
      <g fill="none" stroke="#e8c872" strokeOpacity="0.18" strokeWidth="1">
        <circle cx="210" cy="80" r="70" strokeDasharray="2 4" />
        <circle cx="210" cy="80" r="52" />
        <path d="M210 4 V156" />
        <path d="M148 18 L272 142" />
      </g>

      {/* Layer 2: slanted glowing ring, drawn BEFORE the letters so it passes behind them */}
      <ellipse
        cx="210"
        cy="80"
        rx="175"
        ry="38"
        transform="rotate(-24 210 80)"
        fill="none"
        stroke={`url(#${ringGradient})`}
        strokeWidth="2.2"
        filter={`url(#${glow})`}
      />

      {/* Layer 3 (front): letters */}
      <text
        x="210"
        y="108"
        textAnchor="middle"
        fill={`url(#${textGradient})`}
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '84px',
          fontWeight: 500,
          letterSpacing: '6px',
        }}
      >
        ORBIT
      </text>

      {/* Sparkles, placed in the empty space around the letters */}
      <g fill="#f6dd9a">
        <path d={sparkle(356, 36, 9)} />
        <path d={sparkle(84, 132, 8)} />
        <circle cx="64" cy="64" r="1.8" opacity="0.7" />
        <circle cx="350" cy="112" r="1.8" opacity="0.7" />
        <circle cx="150" cy="16" r="1.5" opacity="0.6" />
      </g>

      {/* Crown, raised so it clears the top of the letters */}
      {crown && (
        <g
          transform="translate(210 26) scale(0.9)"
          fill={`url(#${textGradient})`}
          stroke="#b8913f"
          strokeWidth="0.8"
        >
          <path d="M-22 0 L-26 -22 L-12 -12 L0 -28 L12 -12 L26 -22 L22 0 Z" />
          <circle cx="-26" cy="-24" r="2.4" fill="#f6dd9a" stroke="none" />
          <circle cx="0" cy="-30" r="2.8" fill="#f6dd9a" stroke="none" />
          <circle cx="26" cy="-24" r="2.4" fill="#f6dd9a" stroke="none" />
        </g>
      )}
    </svg>
  )
}