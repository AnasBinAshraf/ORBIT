const MS_PER_DAY = 86400000

const sameYearFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const otherYearFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// One value per calendar day in the reader's time zone. Used to spot where a new day starts.
export function dayKey(value: string | Date) {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

// "Today", "Yesterday", then the weekday and date (the year is added for earlier years).
export function dayLabel(value: string | Date, now: Date = new Date()) {
  const date = new Date(value)
  const diffDays = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / MS_PER_DAY)

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (date.getFullYear() === now.getFullYear()) return sameYearFormatter.format(date)
  return otherYearFormatter.format(date)
}