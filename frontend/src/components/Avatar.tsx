import { useState } from 'react'
import styles from '../styles/components/Avatar.module.css'

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl'

interface AvatarProps {
  name: string
  src?: string | null
  size?: AvatarSize
}

function hueFromName(name: string) {
  let hash = 0

  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 360

  return hash
}

export default function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const className = `${styles.avatar} ${styles[size]}`

  if (src && failedSrc !== src) {
    return <img className={className} src={src} alt="" onError={() => setFailedSrc(src)} />
  }

  return (
    <span
      className={className}
      style={{ backgroundColor: `hsl(${hueFromName(name)} 45% 40%)` }}
      aria-hidden="true"
    >
      {name.charAt(0).toUpperCase() || '?'}
    </span>
  )
}