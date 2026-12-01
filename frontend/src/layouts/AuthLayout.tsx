import type { ReactNode } from 'react'
import TiltLogo from '../components/TiltLogo'
import styles from '../styles/layouts/AuthLayout.module.css'

interface AuthLayoutProps {
  title: string
  subtitle: string
  footer: ReactNode
  children: ReactNode
}

export default function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>

        {children}

        <p className={styles.footer}>{footer}</p>
      </div>

      <div className={styles.logoSide} aria-hidden="true">
        <div className={styles.glow} />
        <div className={styles.bigLogo} data-orbit-logo="auth">
          <TiltLogo />
        </div>
      </div>
    </main>
  )
}