import type { ScheduleDay } from '../types/message'

const MINUTE = 60 * 1000

export function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function formatDay(ms: number) {
  return new Date(ms).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatLength(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest} min`

  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

export function formatRange(startIso: string, minutes: number) {
  const start = new Date(startIso).getTime()

  return `${formatDay(start)} · ${formatTime(start)} – ${formatTime(start + minutes * MINUTE)}`
}

export function daySlots(day: ScheduleDay, slotMinutes: number) {
  const size = slotMinutes * MINUTE
  const end = new Date(day.end).getTime()
  const slots: number[] = []

  for (let at = new Date(day.start).getTime(); at + size <= end; at += size) {
    slots.push(at)
  }

  return slots
}

export function toDateInput(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)

  return new Date(year, month - 1, day)
}

export function toMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number)

  return hours * 60 + minutes
}

export function countDays(from: string, to: string) {
  const diff = parseDate(to).getTime() - parseDate(from).getTime()

  return Math.round(diff / (24 * 60 * MINUTE)) + 1
}

export function buildDays(
  mode: 'time' | 'day',
  from: string,
  to: string,
  windowStart: string,
  windowEnd: string,
): ScheduleDay[] {
  const first = parseDate(from)
  const total = countDays(from, to)
  const startMinutes = mode === 'day' ? 0 : toMinutes(windowStart)
  const endMinutes = mode === 'day' ? 1440 : toMinutes(windowEnd) || 1440
  const days: ScheduleDay[] = []

  for (let n = 0; n < total; n++) {
    const year = first.getFullYear()
    const month = first.getMonth()
    const date = first.getDate() + n

    days.push({
      start: new Date(year, month, date, 0, startMinutes).toISOString(),
      end: new Date(year, month, date, 0, endMinutes).toISOString(),
    })
  }

  return days
}