import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  removeCommunityIcon,
  updateCommunityDetails,
  uploadCommunityIcon,
} from '../services/community.service'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import Avatar from './Avatar'
import AvatarFrame from './AvatarFrame'
import Button from './Button'
import Input from './Input'
import type { Community, CommunityDetails } from '../types/community'
import styles from '../styles/components/CommunityEditor.module.css'

interface CommunityEditorProps {
  community: Community
  onClose: () => void
}

const MAX_ICON_SIZE = 10 * 1024 * 1024
const ACCEPTED_TYPES = 'image/png,image/jpeg,image/gif,image/webp'
const DESCRIPTION_LIMIT = 300

export default function CommunityEditor({ community, onClose }: CommunityEditorProps) {
  const patchCommunity = useCommunityStore((s) => s.patchCommunity)
  const inputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(community.name)
  const [description, setDescription] = useState(community.description)
  const [isIconBusy, setIsIconBusy] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const trimmedName = name.trim()
  const trimmedDescription = description.trim()
  const nameError =
    trimmedName.length < 3 || trimmedName.length > 50
      ? 'Name must be between 3 and 50 characters'
      : ''
  const unchanged =
    trimmedName === community.name && trimmedDescription === community.description

  async function runIcon(action: () => Promise<CommunityDetails>) {
    setIsIconBusy(true)
    setError('')

    try {
      patchCommunity(community._id, await action())
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsIconBusy(false)
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (file.size > MAX_ICON_SIZE) {
      setError('Image is too large (max 10 MB)')
      return
    }

    void runIcon(() => uploadCommunityIcon(community._id, file))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSaving || nameError || unchanged) return

    const changes: { name?: string; description?: string } = {}
    if (trimmedName !== community.name) changes.name = trimmedName
    if (trimmedDescription !== community.description) changes.description = trimmedDescription

    setIsSaving(true)
    setError('')
    setSaved(false)

    try {
      patchCommunity(community._id, await updateCommunityDetails(community._id, changes))
      setSaved(true)
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className={styles.card} aria-label="Edit community">
      <h2 className={styles.heading}>Edit community</h2>

      <div className={styles.iconRow}>
        <AvatarFrame>
          <Avatar name={community.name} src={community.icon} size="xl" />
        </AvatarFrame>

        <div className={styles.iconActions}>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES}
            onChange={handleFile}
            hidden
          />
          <Button type="button" loading={isIconBusy} onClick={() => inputRef.current?.click()}>
            {community.icon ? 'Change icon' : 'Upload icon'}
          </Button>
          {community.icon && (
            <Button
              type="button"
              variant="ghost"
              disabled={isIconBusy}
              onClick={() => runIcon(() => removeCommunityIcon(community._id))}
            >
              Remove
            </Button>
          )}
          <p className={styles.hint}>JPEG, PNG, GIF or WebP, up to 10 MB.</p>
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input
          label="Name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setSaved(false)
          }}
          maxLength={50}
          error={name !== community.name ? nameError : ''}
        />

        <div className={styles.field}>
          <label className={styles.label} htmlFor="community-description">
            Description
          </label>
          <textarea
            id="community-description"
            className={styles.textarea}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value)
              setSaved(false)
            }}
            maxLength={DESCRIPTION_LIMIT}
            rows={4}
          />
          <span className={styles.hint}>
            {description.length}/{DESCRIPTION_LIMIT}
          </span>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className={styles.success} role="status">
            Community saved.
          </p>
        )}

        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
            Close
          </Button>
          <Button type="submit" loading={isSaving} disabled={Boolean(nameError) || unchanged}>
            Save changes
          </Button>
        </div>
      </form>
    </section>
  )
}