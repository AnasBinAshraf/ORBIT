import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useCommunityMembers } from '../hooks/useCommunityMembers'
import { useNow } from '../hooks/useNow'
import { useAuthStore } from '../store/auth.store'
import { confirmAction } from '../store/confirm.store'
import { useMessageStore } from '../store/message.store'
import { getApiError } from '../utils/getApiError'
import { daySlots, formatDay, formatLength, formatRange, formatTime } from '../utils/schedule'
import type { MessageScope, Schedule, ScheduleSuggestion } from '../types/message'
import styles from '../styles/components/ScheduleCard.module.css'

interface ScheduleCardProps {
  messageId: string
  schedule: Schedule
  scope: MessageScope
  communityId?: string
  canManage: boolean
  onError: (message: string) => void
}

type PaintMode = 'add' | 'remove'

export default function ScheduleCard({
  messageId,
  schedule,
  scope,
  communityId,
  canManage,
  onError,
}: ScheduleCardProps) {
  const saveAvailability = useMessageStore((s) => s.saveAvailability)
  const fixSchedule = useMessageStore((s) => s.fixSchedule)
  const currentUserId = useAuthStore((s) => s.user?._id)
  const members = useCommunityMembers(communityId)
  const now = useNow(schedule.closed ? null : 30000)

  const [draft, setDraft] = useState<number[] | null>(null)
  const [inspect, setInspect] = useState<number | null>(null)
  const [isBusy, setIsBusy] = useState(false)
  const painting = useRef<PaintMode | null>(null)

  const isTime = schedule.mode === 'time'
  const closed = schedule.closed
  const selected = draft ?? schedule.myCells
  const slotMinutes = schedule.slotMinutes ?? 30
  const lengthMinutes = schedule.lengthMinutes ?? slotMinutes

  const selectedSet = useMemo(() => new Set(selected), [selected])

  const names = useMemo(
    () =>
      new Map<string, string>(
        (members ?? []).map((member) => [member.userId, member.displayName || member.username] as const),
      ),
    [members],
  )

  const byCell = useMemo(() => {
    const map = new Map<number, string[]>()
    const others = schedule.responses.filter((entry) => entry.userId !== currentUserId)
    const everyone = currentUserId
      ? [...others, { userId: currentUserId, cells: selected }]
      : others

    for (const entry of everyone) {
      for (const cell of entry.cells) {
        const list = map.get(cell)

        if (list) list.push(entry.userId)
        else map.set(cell, [entry.userId])
      }
    }

    return map
  }, [schedule.responses, selected, currentUserId])

  const most = Math.max(1, ...Array.from(byCell.values(), (list) => list.length))

  const columns = useMemo(
    () => (isTime ? schedule.days.map((day) => daySlots(day, slotMinutes)) : []),
    [isTime, schedule.days, slotMinutes],
  )
  const rows = Array.from({ length: Math.max(0, ...columns.map((slots) => slots.length)) }, (_, row) => row)

  useEffect(() => {
    function stop() {
      painting.current = null
    }

    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)

    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])

  function nameOf(userId: string) {
    return names.get(userId) ?? 'Former member'
  }

  function heat(count: number) {
    if (count === 0) return undefined

    return { backgroundColor: `rgb(99 102 241 / ${Math.round((count / most) * 70) + 10}%)` }
  }

  function setCell(cell: number, mode: PaintMode) {
    setDraft((current) => {
      const base = current ?? schedule.myCells
      const has = base.includes(cell)

      if (mode === 'add' && !has) return [...base, cell]
      if (mode === 'remove' && has) return base.filter((item) => item !== cell)

      return current
    })
  }

  function toggleCell(cell: number, blocked: boolean) {
    if (blocked) return

    setCell(cell, selectedSet.has(cell) ? 'remove' : 'add')
  }

  function startPaint(cell: number, blocked: boolean) {
    setInspect(cell)
    if (blocked) return

    const mode: PaintMode = selectedSet.has(cell) ? 'remove' : 'add'

    painting.current = mode
    setCell(cell, mode)
  }

  function continuePaint(cell: number, blocked: boolean) {
    setInspect(cell)

    if (painting.current && !blocked) setCell(cell, painting.current)
  }

  async function run(action: () => Promise<void>) {
    if (isBusy) return

    setIsBusy(true)
    onError('')

    try {
      await action()
    } catch (err) {
      onError(getApiError(err).message)
    } finally {
      setIsBusy(false)
    }
  }

  function handleSave() {
    run(async () => {
      await saveAvailability(scope, messageId, selected)
      setDraft(null)
    })
  }

  function describe(suggestion: ScheduleSuggestion) {
    return isTime
      ? formatRange(suggestion.start, lengthMinutes)
      : formatDay(new Date(suggestion.start).getTime())
  }

  async function handleFix(suggestion: ScheduleSuggestion) {
    const confirmed = await confirmAction({
      title: 'Fix this schedule',
      message: `Fix this for ${describe(suggestion)}? Nobody will be able to change their availability afterwards.`,
      confirmLabel: 'Fix it',
    })
    if (!confirmed) return

    run(() => fixSchedule(scope, messageId, suggestion.start))
  }

  const inspectNames = inspect !== null ? (byCell.get(inspect) ?? []).map(nameOf) : []

  return (
    <div className={styles.card}>
      <p className={styles.title}>{schedule.title}</p>
      <p className={styles.kind}>
        {isTime
          ? `${formatLength(lengthMinutes)} meeting · mark every stretch you are free`
          : 'Mark every day you are free'}
      </p>

      {schedule.fixedStart && (
        <p className={styles.fixed}>
          Fixed for{' '}
          {isTime
            ? formatRange(schedule.fixedStart, lengthMinutes)
            : formatDay(new Date(schedule.fixedStart).getTime())}
        </p>
      )}

      {isTime ? (
        <div className={styles.scroller}>
          <div
            className={styles.grid}
            style={{ gridTemplateColumns: `56px repeat(${columns.length}, minmax(64px, 1fr))` }}
          >
            <span />
            {schedule.days.map((day) => (
              <span key={day.start} className={styles.dayHead}>
                {formatDay(new Date(day.start).getTime())}
              </span>
            ))}

            {rows.map((row) => {
              const label = columns.find((slots) => slots[row] !== undefined)?.[row]

              return (
                <Fragment key={row}>
                  <span className={styles.rowLabel}>
                    {label !== undefined && new Date(label).getMinutes() % 30 === 0
                      ? formatTime(label)
                      : ''}
                  </span>

                  {columns.map((slots, column) => {
                    const cell = slots[row]

                    if (cell === undefined) return <span key={column} />

                    const count = byCell.get(cell)?.length ?? 0
                    const blocked = closed || cell <= now
                    const isSelected = selectedSet.has(cell)
                    const classes = [styles.cell]

                    if (isSelected) classes.push(styles.cellSelected)
                    if (blocked) classes.push(styles.cellBlocked)

                    return (
                      <button
                        key={cell}
                        type="button"
                        className={classes.join(' ')}
                        style={heat(count)}
                        aria-pressed={isSelected}
                        aria-disabled={blocked}
                        aria-label={`${formatDay(cell)} ${formatTime(cell)}, ${count} free`}
                        onPointerDown={(event) => {
                          event.preventDefault()
                          startPaint(cell, blocked)
                        }}
                        onPointerEnter={() => continuePaint(cell, blocked)}
                        onClick={(event) => {
                          if (event.detail === 0) toggleCell(cell, blocked)
                        }}
                      >
                        {count > 0 ? count : ''}
                      </button>
                    )
                  })}
                </Fragment>
              )
            })}
          </div>
        </div>
      ) : (
        <ul className={styles.dayList}>
          {schedule.days.map((day) => {
            const cell = new Date(day.start).getTime()
            const people = byCell.get(cell) ?? []
            const blocked = closed || new Date(day.end).getTime() <= now
            const isSelected = selectedSet.has(cell)

            return (
              <li key={day.start}>
                <button
                  type="button"
                  className={isSelected ? styles.dayRowSelected : styles.dayRow}
                  aria-pressed={isSelected}
                  aria-disabled={blocked}
                  onClick={() => toggleCell(cell, blocked)}
                >
                  <span
                    className={styles.bar}
                    style={{ width: `${Math.round((people.length / most) * 100)}%` }}
                    aria-hidden="true"
                  />
                  <span className={styles.dayName}>{formatDay(cell)}</span>
                  <span className={styles.dayCount}>{people.length}</span>
                </button>
                {people.length > 0 && (
                  <p className={styles.names}>{people.map(nameOf).join(', ')}</p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {isTime && inspect !== null && (
        <p className={styles.names}>
          {formatDay(inspect)} {formatTime(inspect)}:{' '}
          {inspectNames.length > 0 ? inspectNames.join(', ') : 'nobody free yet'}
        </p>
      )}

      {draft !== null && !closed && (
        <div className={styles.saveRow}>
          <button type="button" className={styles.primary} onClick={handleSave} disabled={isBusy}>
            {isBusy ? 'Saving...' : 'Save availability'}
          </button>
          <button
            type="button"
            className={styles.link}
            onClick={() => setDraft(null)}
            disabled={isBusy}
          >
            Reset
          </button>
        </div>
      )}

      {!closed && schedule.best.length > 0 && (
        <div className={styles.suggestions}>
          <p className={styles.label}>{isTime ? 'Best times' : 'Best days'}</p>
          <ul className={styles.suggestionList}>
            {schedule.best.map((suggestion) => (
              <li key={suggestion.start} className={styles.suggestion}>
                <div>
                  <span className={styles.suggestionTitle}>{describe(suggestion)}</span>
                  <span className={styles.hint}>
                    {isTime
                      ? `${suggestion.full ?? 0} can attend the whole time${
                          suggestion.partial ? `, ${suggestion.partial} more part of it` : ''
                        }`
                      : `${suggestion.count ?? 0} free`}
                  </span>
                </div>
                {canManage && (
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() => handleFix(suggestion)}
                    disabled={isBusy}
                  >
                    {isTime ? 'Fix this time' : 'Fix this day'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className={styles.footer}>
        {schedule.totalResponders} {schedule.totalResponders === 1 ? 'person' : 'people'} responded
        {closed ? ' · Closed' : ''}
      </p>
    </div>
  )
}