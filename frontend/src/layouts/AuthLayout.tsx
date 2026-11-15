import type { ReactNode } from 'react'
import OrbitLogo from '../components/OrbitLogo'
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
        <div className={styles.brand}>
          <OrbitLogo size="md" crown />
        </div>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>

        {children}

        <p className={styles.footer}>{footer}</p>
      </div>
    </main>
  )
}