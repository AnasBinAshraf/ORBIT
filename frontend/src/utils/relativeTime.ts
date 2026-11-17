const MINUTE_MS = 60 * 1000

export function formatRelative(iso: string, now: number) {
  const minutes = Math.floor(Math.max(0, now - new Date(iso).getTime()) / MINUTE_MS)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`

  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' })
}