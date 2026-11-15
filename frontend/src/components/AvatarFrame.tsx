import type { ReactNode } from 'react'
import styles from '../styles/components/AvatarFrame.module.css'

interface AvatarFrameProps {
  children: ReactNode
}

export default function AvatarFrame({ children }: AvatarFrameProps) {
  return (
    <div className={styles.frame}>
      <img
        className={styles.ornament}
        src="/ornaments/avatar-frame.svg"
        alt=""
        aria-hidden="true"
      />
      <div className={styles.portrait}>{children}</div>
    </div>
  )
}