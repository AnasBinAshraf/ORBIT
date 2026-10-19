import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { updateJoinMode } from '../services/community.service'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/JoinModeSetting.module.css'

interface JoinModeSettingProps {
  communityId: string
}

export default function JoinModeSetting({ communityId }: JoinModeSettingProps) {
  const joinMode = useCommunityStore(
    (s) => s.communities.find((c) => c._id === communityId)?.joinMode ?? 'open',
  )
  const patchCommunity = useCommunityStore((s) => s.patchCommunity)

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked ? 'approval' : 'open'

    setError('')
    setIsSaving(true)

    try {
      const saved = await updateJoinMode(communityId, next)
      patchCommunity(communityId, { joinMode: saved })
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
          checked={joinMode === 'approval'}
          disabled={isSaving}
          onChange={handleChange}
        />
        <span className={styles.text}>
          <span className={styles.title}>Require approval to join</span>
          <span className={styles.hint}>
            Anyone with the invite code must be approved by an owner or admin.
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