import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from './Button'
import Input from './Input'
import { useTeamStore } from '../store/team.store'
import { getApiError } from '../utils/getApiError'
import type { Team } from '../types/team'
import styles from '../styles/components/CreateTeamForm.module.css'

interface EditTeamFormProps {
  team: Team
  onClose: () => void
}

export default function EditTeamForm({ team, onClose }: EditTeamFormProps) {
  const updateTeam = useTeamStore((s) => s.updateTeam)

  const [name, setName] = useState(team.name)
  const [description, setDescription] = useState(team.description)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const trimmedName = name.trim()
    const trimmedDescription = description.trim()

    if (trimmedName.length < 2 || trimmedName.length > 40) {
      setError('Use 2-40 characters')
      return
    }

    if (trimmedName === team.name && trimmedDescription === team.description) {
      onClose()
      return
    }

    setSubmitting(true)

    try {
      await updateTeam(team.community, team._id, {
        name: trimmedName,
        description: trimmedDescription,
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
      <Input
        label="Team name"
        name="name"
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
          Save
        </Button>
      </div>
    </form>
  )
}