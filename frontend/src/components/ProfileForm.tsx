import { useState } from 'react'
import type { FormEvent } from 'react'
import { updateProfile } from '../services/user.service'
import { useAuthStore } from '../store/auth.store'
import { getApiError } from '../utils/getApiError'
import Button from './Button'
import styles from '../styles/components/SettingsSection.module.css'

const BIO_LIMIT = 160

export default function ProfileForm() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)

  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const name = displayName.trim()
  const unchanged = name === user?.displayName && bio.trim() === (user?.bio ?? '')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSaving || !name || unchanged) return

    setIsSaving(true)
    setError('')
    setSaved(false)

    try {
      setUser(await updateProfile({ displayName: name, bio: bio.trim() }))
      setSaved(true)
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className={styles.section} aria-labelledby="profile-heading">
      <h2 id="profile-heading" className={styles.heading}>
        Profile
      </h2>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="display-name">
            Display name
          </label>
          <input
            id="display-name"
            className={styles.input}
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value)
              setSaved(false)
            }}
            maxLength={40}
            required
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="bio">
            Bio
          </label>
          <textarea
            id="bio"
            className={styles.textarea}
            value={bio}
            onChange={(event) => {
              setBio(event.target.value)
              setSaved(false)
            }}
            maxLength={BIO_LIMIT}
            rows={3}
          />
          <span className={styles.counter}>
            {bio.length}/{BIO_LIMIT}
          </span>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className={styles.success} role="status">
            Profile saved.
          </p>
        )}

        <div className={styles.submit}>
          <Button type="submit" loading={isSaving} disabled={!name || unchanged}>
            Save changes
          </Button>
        </div>
      </form>
    </section>
  )
}