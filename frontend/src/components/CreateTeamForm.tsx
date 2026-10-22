import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from './Button'
import Input from './Input'
import { useTeamStore } from '../store/team.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/CreateTeamForm.module.css'

interface CreateTeamFormProps {
  communityId: string
  onClose: () => void
}

export default function CreateTeamForm({ communityId, onClose }: CreateTeamFormProps) {
  const navigate = useNavigate()
  const createTeam = useTeamStore((s) => s.createTeam)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const trimmed = name.trim()
    if (trimmed.length < 2 || trimmed.length > 40) {
      setError('Use 2-40 characters')
      return
    }

    setSubmitting(true)

    try {
      const team = await createTeam(communityId, {
        name: trimmed,
        description: description.trim(),
      })
      onClose()
      navigate(`/communities/${communityId}/teams/${team._id}`)
    } catch (err) {
      const { message, fieldErrors } = getApiError(err)
      setError(fieldErrors.name ?? message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <Input
        label="Team name"
        name="name"
        placeholder="e.g. Dev Team"
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setError('')
        }}
        error={error}
        autoFocus
      />
      <Input
        label="Description (optional)"
        name="description"
        value={description}
        maxLength={200}
        onChange={(event) => setDescription(event.target.value)}
      />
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