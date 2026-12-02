import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Input from './Input'
import Button from './Button'
import Avatar from './Avatar'
import CommunitySearch from './CommunitySearch'
import { previewCommunity } from '../services/community.service'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import type { CommunityPreviewResult } from '../types/community'
import styles from '../styles/components/JoinCommunityForm.module.css'

interface JoinCommunityFormProps {
  onClose: () => void
}

function formatMembers(count: number) {
  return `${count} ${count === 1 ? 'member' : 'members'}`
}

export default function JoinCommunityForm({ onClose }: JoinCommunityFormProps) {
  const joinCommunity = useCommunityStore((s) => s.joinCommunity)

  const [code, setCode] = useState('')
  const [preview, setPreview] = useState<CommunityPreviewResult | null>(null)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setCode(e.target.value)
    setError('')
  }

  function handleBack() {
    setPreview(null)
    setError('')
  }

  async function handlePreview(e: FormEvent) {
    e.preventDefault()

    const trimmed = code.trim()
    if (!trimmed) {
      setError('Enter an invite code')
      return
    }

    setSubmitting(true)

    try {
      setPreview(await previewCommunity(trimmed))
    } catch (err) {
      const { message, fieldErrors } = getApiError(err)
      setError(fieldErrors.code ?? message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleJoin() {
    setSubmitting(true)
    setError('')

    try {
      const result = await joinCommunity(code.trim())

      if (result.status === 'joined') {
        onClose()
        return
      }

      setSent(true)
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!preview) {
    return (
      <form className={styles.form} onSubmit={handlePreview} noValidate>
        <h3 className={styles.title}>Join a community</h3>
        <Input
          label="Invite code"
          name="code"
          placeholder="Paste the code you were given"
          autoComplete="off"
          value={code}
          onChange={handleChange}
          error={error}
          autoFocus
        />
        <CommunitySearch />
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Continue
          </Button>
        </div>
      </form>
    )
  }

  const { community, status } = preview
  const needsApproval = community.joinMode === 'approval'

  if (sent) {
    return (
      <div className={styles.form}>
        <h3 className={styles.title}>Request sent</h3>
        <p className={styles.notice}>
          {community.name} will let you in once an owner or admin approves your request.
        </p>
        <Button type="button" onClick={onClose}>
          Done
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.form}>
      <h3 className={styles.title}>Join a community</h3>

      <div className={styles.preview}>
        <Avatar name={community.name} src={community.icon} size="lg" />
        <div className={styles.previewInfo}>
          <h4 className={styles.previewName}>{community.name}</h4>
          <p className={styles.previewMeta}>
            {formatMembers(community.memberCount)}
            {needsApproval && ' · Approval required'}
          </p>
        </div>
      </div>

      {community.description && <p className={styles.description}>{community.description}</p>}

      {status === 'member' && (
        <p className={styles.notice}>You are already a member of this community.</p>
      )}
      {status === 'pending' && (
        <p className={styles.notice}>Your request is waiting for approval.</p>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={handleBack} disabled={submitting}>
          Back
        </Button>
        {status === 'none' ? (
          <Button type="button" onClick={handleJoin} loading={submitting}>
            {needsApproval ? 'Ask to join' : 'Join'}
          </Button>
        ) : (
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        )}
      </div>
    </div>
  )
}