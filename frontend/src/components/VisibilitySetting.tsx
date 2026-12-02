import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { updateVisibility } from '../services/community.service'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/JoinModeSetting.module.css'

interface VisibilitySettingProps {
  communityId: string
}

export default function VisibilitySetting({ communityId }: VisibilitySettingProps) {
  const visibility = useCommunityStore(
    (s) => s.communities.find((c) => c._id === communityId)?.visibility ?? 'private',
  )
  const patchCommunity = useCommunityStore((s) => s.patchCommunity)

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked ? 'public' : 'private'

    setError('')
    setIsSaving(true)

    try {
      const saved = await updateVisibility(communityId, next)
      patchCommunity(communityId, { visibility: saved })
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className={styles.section}>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={visibility === 'public'}
          disabled={isSaving}
          onChange={handleChange}
        />
        <span className={styles.text}>
          <span className={styles.title}>Public community</span>
          <span className={styles.hint}>
            Anyone can find it by searching. Private means invite code only.
          </span>
        </span>
      </label>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  )
}