import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Input from './Input'
import Button from './Button'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/JoinCommunityForm.module.css'

interface JoinCommunityFormProps {
  onClose: () => void
}

export default function JoinCommunityForm({ onClose }: JoinCommunityFormProps) {
  const joinCommunity = useCommunityStore((s) => s.joinCommunity)

  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setCode(e.target.value)
    setError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    const trimmed = code.trim()
    if (!trimmed) {
      setError('Enter an invite code')
      return
    }

    setSubmitting(true)

    try {
      await joinCommunity(trimmed)
      onClose()
    } catch (err) {
      const { message, fieldErrors } = getApiError(err)
      setError(fieldErrors.code ?? message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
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
      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Join
        </Button>
      </div>
    </form>
  )
}