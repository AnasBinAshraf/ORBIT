import { Link } from 'react-router-dom'
import OrbitLogo from '../components/OrbitLogo'
import type { InfoSection } from '../types/info'
import styles from '../styles/layouts/InfoLayout.module.css'

interface InfoLayoutProps {
  title: string
  updated?: string
  sections: InfoSection[]
}

export default function InfoLayout({ title, updated, sections }: InfoLayoutProps) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label="Orbit home">
          <OrbitLogo size="sm" showRing={false} />
        </Link>
        <Link to="/" className={styles.back}>
          ← Back to home
        </Link>
      </header>

      <article className={styles.card}>
        <h1 className={styles.title}>{title}</h1>
        {updated && <p className={styles.updated}>{updated}</p>}

        {sections.map((section) => (
          <section key={section.heading} className={styles.section}>
            <h2 className={styles.heading}>{section.heading}</h2>
            {section.paragraphs.map((text) => (
              <p key={text} className={styles.paragraph}>
                {text}
              </p>
            ))}
          </section>
        ))}
      </article>
    </main>
  )
}