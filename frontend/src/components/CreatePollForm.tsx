import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMessageStore } from '../store/message.store'
import { getApiError } from '../utils/getApiError'
import type { MessageScope } from '../types/message'
import Button from './Button'
import Input from './Input'
import styles from '../styles/components/CreatePollForm.module.css'

interface CreatePollFormProps {
  scope: MessageScope
  onClose: () => void
}

const MAX_QUESTION = 300
const MAX_OPTION = 100
const MIN_OPTIONS = 2
const MAX_OPTIONS = 10
const MIN_WAIT = 5 * 60 * 1000
const MAX_WAIT = 30 * 24 * 60 * 60 * 1000

function checkPoll(question: string, options: string[], closesAt: string) {
  if (!question) return 'Add a question'
  if (options.length < MIN_OPTIONS) return 'Add at least two options'

  if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
    return 'Options must be different from each other'
  }

  if (closesAt) {
    const wait = new Date(closesAt).getTime() - Date.now()

    if (Number.isNaN(wait) || wait < MIN_WAIT || wait > MAX_WAIT) {
      return 'Close time must be between 5 minutes and 30 days from now'
    }
  }

  return ''
}

export default function CreatePollForm({ scope, onClose }: CreatePollFormProps) {
  const createPoll = useMessageStore((s) => s.createPoll)

  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [allowMultiple, setAllowMultiple] = useState(false)
  const [anonymous, setAnonymous] = useState(false)
  const [closesAt, setClosesAt] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')

  function changeOption(index: number, value: string) {
    setOptions((list) => list.map((item, i) => (i === index ? value : item)))
  }

  function addOption() {
    setOptions((list) => [...list, ''])
  }

  function removeOption(index: number) {
    setOptions((list) => list.filter((_, i) => i !== index))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSending) return

    const text = question.trim()
    const cleaned = options.map((option) => option.trim()).filter(Boolean)
    const problem = checkPoll(text, cleaned, closesAt)

    if (problem) {
      setError(problem)
      return
    }

    setIsSending(true)
    setError('')

    try {
      await createPoll(scope, {
        question: text,
        options: cleaned,
        allowMultiple,
        anonymous,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
      })
      onClose()
    } catch (err) {
      setError(getApiError(err).message)
      setIsSending(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.header}>
        <h3 className={styles.title}>Create a poll</h3>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close poll form">
          ×
        </button>
      </div>

      <Input
        label="Question"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        maxLength={MAX_QUESTION}
        placeholder="What should we decide?"
        autoFocus
      />

      <ul className={styles.options}>
        {options.map((option, index) => (
          <li key={index} className={styles.optionRow}>
            <input
              className={styles.optionInput}
              value={option}
              onChange={(event) => changeOption(index, event.target.value)}
              maxLength={MAX_OPTION}
              placeholder={`Option ${index + 1}`}
              aria-label={`Option ${index + 1}`}
            />
            {options.length > MIN_OPTIONS && (
              <button
                type="button"
                className={styles.removeButton}
                onClick={() => removeOption(index)}
                aria-label={`Remove option ${index + 1}`}
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ul>

      {options.length < MAX_OPTIONS && (
        <button type="button" className={styles.linkButton} onClick={addOption}>
          Add option
        </button>
      )}

      <div className={styles.settings}>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={allowMultiple}
            onChange={(event) => setAllowMultiple(event.target.checked)}
          />
          Allow multiple choices
        </label>

        <label className={styles.check}>
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(event) => setAnonymous(event.target.checked)}
          />
          Anonymous voting (nobody can see who voted for what)
        </label>

        <label className={styles.dateLabel}>
          Close automatically (optional)
          <input
            type="datetime-local"
            className={styles.dateInput}
            value={closesAt}
            onChange={(event) => setClosesAt(event.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={onClose} disabled={isSending}>
          Cancel
        </Button>
        <Button type="submit" loading={isSending}>
          Post poll
        </Button>
      </div>
    </form>
  )
}