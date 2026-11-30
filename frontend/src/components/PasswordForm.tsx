import { useState } from 'react'
import type { FormEvent } from 'react'
import { changePassword } from '../services/user.service'
import { getApiError } from '../utils/getApiError'
import Button from './Button'
import styles from '../styles/components/SettingsSection.module.css'
import { useAuthStore } from '../store/auth.store'

export default function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const setToken = useAuthStore((state) => state.setToken)

  const mismatch = confirmation !== '' && confirmation !== newPassword
  const incomplete = !currentPassword || newPassword.length < 8 || confirmation !== newPassword

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSaving || incomplete) return

    setIsSaving(true)
    setError('')
    setSaved(false)

    try {
      const token = await changePassword({ currentPassword, newPassword })
      setToken(token)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmation('')
      setSaved(true)
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className={styles.section} aria-labelledby="password-heading">
      <h2 id="password-heading" className={styles.heading}>
        Password
      </h2>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="current-password">
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            className={styles.input}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="new-password">
            New password
          </label>
          <input
            id="new-password"
            type="password"
            className={styles.input}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            maxLength={72}
          />
          <span className={styles.counter}>At least 8 characters.</span>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="confirm-password">
            Confirm new password
          </label>
          <input
            id="confirm-password"
            type="password"
            className={styles.input}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="new-password"
            maxLength={72}
          />
          {mismatch && <span className={styles.counterOver}>Passwords do not match.</span>}
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className={styles.success} role="status">
            Password changed.
          </p>
        )}

        <div className={styles.submit}>
          <Button type="submit" loading={isSaving} disabled={incomplete}>
            Change password
          </Button>
        </div>
      </form>
    </section>
  )
}