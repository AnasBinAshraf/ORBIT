import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { removeAvatar, uploadAvatar } from '../services/user.service'
import { useAuthStore } from '../store/auth.store'
import { getApiError } from '../utils/getApiError'
import type { User } from '../types/auth'
import Avatar from './Avatar'
import AvatarFrame from './AvatarFrame'
import Button from './Button'
import styles from '../styles/components/SettingsSection.module.css'

const MAX_SIZE = 10 * 1024 * 1024
const ACCEPTED_TYPES = 'image/png,image/jpeg,image/gif,image/webp'

export default function AvatarUploader() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)

  const inputRef = useRef<HTMLInputElement>(null)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<User>) {
    setIsBusy(true)
    setError('')

    try {
      setUser(await action())
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsBusy(false)
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (file.size > MAX_SIZE) {
      setError('Image is too large (maximum 10 MB).')
      return
    }

    void run(() => uploadAvatar(file))
  }

  return (
    <section className={styles.section} aria-labelledby="avatar-heading">
      <h2 id="avatar-heading" className={styles.heading}>
        Avatar
      </h2>

      <div className={styles.avatarRow}>
        <AvatarFrame>
          <Avatar name={user?.displayName ?? ''} src={user?.avatar} size="xl" />
        </AvatarFrame>

        <div className={styles.avatarActions}>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES}
            onChange={handleFile}
            hidden
          />
          <Button type="button" loading={isBusy} onClick={() => inputRef.current?.click()}>
            {user?.avatar ? 'Change avatar' : 'Upload avatar'}
          </Button>
          {user?.avatar && (
            <Button type="button" variant="ghost" disabled={isBusy} onClick={() => run(removeAvatar)}>
              Remove avatar
            </Button>
          )}
          <p className={styles.description}>JPEG, PNG, GIF or WebP, up to 10 MB.</p>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  )
}