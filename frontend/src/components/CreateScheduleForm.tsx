import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMessageStore } from '../store/message.store'
import { getApiError } from '../utils/getApiError'
import { buildDays, countDays, formatLength, toDateInput, toMinutes } from '../utils/schedule'
import type { CreateSchedulePayload, MessageScope } from '../types/message'
import Button from './Button'
import Input from './Input'
import styles from '../styles/components/CreateScheduleForm.module.css'

interface CreateScheduleFormProps {
  scope: MessageScope
  onClose: () => void
}

type Mode = 'time' | 'day'

const MAX_TITLE = 100
const MAX_DAYS = 14
const MAX_LENGTH = 480

interface Draft {
  title: string
  mode: Mode
  from: string
  to: string
  windowStart: string
  windowEnd: string
  slotMinutes: number
  lengthMinutes: number
}

function checkDraft(draft: Draft, today: string) {
  const { title, mode, from, to, windowStart, windowEnd, slotMinutes, lengthMinutes } = draft

  if (!title) return 'Add a title'
  if (!from || !to) return 'Pick the dates'
  if (from < today) return 'Dates cannot be in the past'
  if (to < from) return 'The end date cannot be before the start date'
  if (countDays(from, to) > MAX_DAYS) return `Pick at most ${MAX_DAYS} days`

  if (mode === 'day') return ''

  if (!windowStart || !windowEnd) return 'Set the daily window'

  const start = toMinutes(windowStart)
  const end = toMinutes(windowEnd) || 1440

  if (end <= start) return 'The window must end after it starts and cannot cross midnight'
  if ((end - start) % slotMinutes !== 0) return 'The window must be a whole number of slots'
  if (end - start < lengthMinutes) return 'The meeting does not fit inside the window'

  return ''
}

export default function CreateScheduleForm({ scope, onClose }: CreateScheduleFormProps) {
  const createSchedule = useMessageStore((s) => s.createSchedule)

  const [today] = useState(() => toDateInput(new Date()))
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<Mode>('time')
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [windowStart, setWindowStart] = useState('10:00')
  const [windowEnd, setWindowEnd] = useState('20:00')
  const [slotMinutes, setSlotMinutes] = useState(30)
  const [lengthMinutes, setLengthMinutes] = useState(60)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')

  const lengthOptions = Array.from(
    { length: MAX_LENGTH / slotMinutes },
    (_, index) => (index + 1) * slotMinutes,
  )

  function changeFrom(value: string) {
    setFrom(value)
    if (to < value) setTo(value)
  }

  function changeSlot(value: number) {
    setSlotMinutes(value)
    if (lengthMinutes % value !== 0) setLengthMinutes(value * Math.ceil(lengthMinutes / value))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSending) return

    const draft: Draft = {
      title: title.trim(),
      mode,
      from,
      to,
      windowStart,
      windowEnd,
      slotMinutes,
      lengthMinutes,
    }
    const problem = checkDraft(draft, today)

    if (problem) {
      setError(problem)
      return
    }

    const payload: CreateSchedulePayload = {
      title: draft.title,
      mode,
      days: buildDays(mode, from, to, windowStart, windowEnd),
      ...(mode === 'time' ? { slotMinutes, lengthMinutes } : {}),
    }

    setIsSending(true)
    setError('')

    try {
      await createSchedule(scope, payload)
      onClose()
    } catch (err) {
      setError(getApiError(err).message)
      setIsSending(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.header}>
        <h3 className={styles.title}>Find a time</h3>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close form">
          ×
        </button>
      </div>

      <Input
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={MAX_TITLE}
        placeholder="Project sync"
        autoFocus
      />

      <div className={styles.modes}>
        <label className={styles.check}>
          <input
            type="radio"
            name="schedule-mode"
            checked={mode === 'time'}
            onChange={() => setMode('time')}
          />
          Pick a time
        </label>
        <label className={styles.check}>
          <input
            type="radio"
            name="schedule-mode"
            checked={mode === 'day'}
            onChange={() => setMode('day')}
          />
          Pick a day
        </label>
      </div>

      <div className={styles.fields}>
        <label className={styles.field}>
          From date
          <input
            type="date"
            className={styles.control}
            value={from}
            min={today}
            onChange={(event) => changeFrom(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          To date
          <input
            type="date"
            className={styles.control}
            value={to}
            min={from}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
      </div>

      {mode === 'time' && (
        <>
          <div className={styles.fields}>
            <label className={styles.field}>
              Window starts
              <input
                type="time"
                step={900}
                className={styles.control}
                value={windowStart}
                onChange={(event) => setWindowStart(event.target.value)}
              />
            </label>
            <label className={styles.field}>
              Window ends (00:00 means midnight)
              <input
                type="time"
                step={900}
                className={styles.control}
                value={windowEnd}
                onChange={(event) => setWindowEnd(event.target.value)}
              />
            </label>
          </div>

          <div className={styles.fields}>
            <label className={styles.field}>
              Slot size
              <select
                className={styles.control}
                value={slotMinutes}
                onChange={(event) => changeSlot(Number(event.target.value))}
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </label>
            <label className={styles.field}>
              Meeting length
              <select
                className={styles.control}
                value={lengthMinutes}
                onChange={(event) => setLengthMinutes(Number(event.target.value))}
              >
                {lengthOptions.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {formatLength(minutes)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}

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
          Post
        </Button>
      </div>
    </form>
  )
}