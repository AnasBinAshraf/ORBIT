import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from './Button'
import { getApiError } from '../utils/getApiError'
import type { ProjectInput } from '../types/project'
import styles from '../styles/components/ProjectsView.module.css'

interface ProjectFormProps {
  onSubmit: (payload: ProjectInput) => Promise<void>
  onClose: () => void
}

export default function ProjectForm({ onSubmit, onClose }: ProjectFormProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    try {
      await onSubmit({ name: name.trim(), description: description.trim() })
      onClose()
    } catch (err) {
      setError(getApiError(err).message)
      setIsSaving(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span className={styles.label}>Project name</span>
        <input
          className={styles.input}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          required
          autoFocus
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Description (optional)</span>
        <textarea
          className={styles.input}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={300}
          rows={3}
        />
      </label>

      {error && (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      )}

      <div className={styles.formActions}>
        <div className={styles.formButton}>
          <Button type="submit" loading={isSaving}>
            Create
          </Button>
        </div>
        <div className={styles.formButton}>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  )
}