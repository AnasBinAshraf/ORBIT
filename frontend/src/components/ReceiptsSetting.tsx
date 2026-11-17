import { useState } from 'react'
import * as userService from '../services/user.service'
import { useAuthStore } from '../store/auth.store'
import { getApiError } from '../utils/getApiError'
import sectionStyles from '../styles/components/SettingsSection.module.css'
import styles from '../styles/components/ReceiptsSetting.module.css'

export default function ReceiptsSetting() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  if (!user) return null

  const enabled = user.readReceipts !== false

  async function toggle() {
    if (isSaving) return

    setIsSaving(true)
    setError('')

    try {
      setUser(await userService.updateProfile({ readReceipts: !enabled }))
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className={sectionStyles.section}>
      <h2 className={sectionStyles.heading}>Privacy</h2>

      <div className={styles.row}>
        <div className={styles.text}>
          <span id="receipts-label" className={sectionStyles.label}>
            Send and see read receipts
          </span>
          <p className={sectionStyles.description}>
            When this is off, people can't see when you've read their messages, and you can't see
            when they've read yours.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="receipts-label"
          className={enabled ? `${styles.switch} ${styles.switchOn}` : styles.switch}
          onClick={toggle}
          disabled={isSaving}
        />
      </div>

      {error && (
        <p className={sectionStyles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  )
}