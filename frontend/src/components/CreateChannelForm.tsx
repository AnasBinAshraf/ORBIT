import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Input from './Input'
import Button from './Button'
import { useChannelStore } from '../store/channel.store'
import { getApiError } from '../utils/getApiError'
import { ACCESS_OPTIONS } from '../utils/channelAccess'
import type { ChannelMinRole, ChannelType } from '../types/channel'
import styles from '../styles/components/CreateChannelForm.module.css'

interface CreateChannelFormProps {
  communityId: string
  onClose: () => void
}

const TYPE_OPTIONS: { value: ChannelType; label: string }[] = [
  { value: 'text', label: '# Text' },
  { value: 'voice', label: '🔊 Voice' },
]

export default function CreateChannelForm({ communityId, onClose }: CreateChannelFormProps) {
  const createChannel = useChannelStore((s) => s.createChannel)

  const [name, setName] = useState('')
  const [type, setType] = useState<ChannelType>('text')
  const [minRole, setMinRole] = useState<ChannelMinRole>('member')
  const [announcementOnly, setAnnouncementOnly] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setName(e.target.value)
    setError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    const trimmed = name.trim()
    if (!/^[a-z0-9-]{2,30}$/i.test(trimmed)) {
      setError('Use 2-30 letters, numbers or hyphens')
      return
    }

    setSubmitting(true)

    try {
      await createChannel(communityId, {
        name: trimmed,
        type,
        minRole,
        announcementOnly: type === 'text' && announcementOnly,
      })
      onClose()
    } catch (err) {
      const { message, fieldErrors } = getApiError(err)
      setError(fieldErrors.name ?? message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <fieldset className={styles.types}>
        <legend className={styles.legend}>Channel type</legend>
        {TYPE_OPTIONS.map((option) => (
          <label key={option.value} className={styles.typeOption}>
            <input
              type="radio"
              name="type"
              value={option.value}
              checked={type === option.value}
              onChange={() => setType(option.value)}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <Input
        label="Channel name"
        name="name"
        placeholder={type === 'voice' ? 'e.g. lounge' : 'e.g. announcements'}
        value={name}
        onChange={handleChange}
        error={error}
        autoFocus
      />
      <label className={styles.field}>
        <span className={styles.label}>Who can see this</span>
        <select
          className={styles.select}
          value={minRole}
          onChange={(e) => setMinRole(e.target.value as ChannelMinRole)}
        >
          {ACCESS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {type === 'text' && (
        <label className={styles.typeOption}>
          <input
            type="checkbox"
            checked={announcementOnly}
            onChange={(e) => setAnnouncementOnly(e.target.checked)}
          />
          Announcement-only (only admins can post)
        </label>
      )}
      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Create
        </Button>
      </div>
    </form>
  )
}