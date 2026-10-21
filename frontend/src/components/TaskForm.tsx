import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from './Button'
import { getApiError } from '../utils/getApiError'
import type { CommunityMember } from '../types/community'
import type { Task, TaskInput } from '../types/project'
import styles from '../styles/components/ProjectBoard.module.css'

interface TaskFormProps {
  members: CommunityMember[] | null
  task?: Task
  onSubmit: (input: TaskInput) => Promise<void>
  onClose: () => void
}

function initialAssignee(task: Task | undefined, members: CommunityMember[] | null) {
  const current = task?.assignee

  if (!current) return ''
  if (members && !members.some((member) => member.userId === current.userId)) return ''

  return current.userId
}

export default function TaskForm({ members, task, onSubmit, onClose }: TaskFormProps) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [assignee, setAssignee] = useState(initialAssignee(task, members))
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? '')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        assignee: assignee || null,
        dueDate: dueDate || null,
      })
      onClose()
    } catch (err) {
      setError(getApiError(err).message)
      setIsSaving(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span className={styles.label}>Title</span>
        <input
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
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
          maxLength={1000}
          rows={3}
        />
      </label>

      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Assignee</span>
          <select
            className={styles.input}
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
          >
            <option value="">Unassigned</option>
            {(members ?? []).map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.displayName || member.username}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.label}>Due date</span>
          <input
            className={styles.input}
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      )}

      <div className={styles.formActions}>
        <div className={styles.formButton}>
          <Button type="submit" loading={isSaving}>
            {task ? 'Save' : 'Create'}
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