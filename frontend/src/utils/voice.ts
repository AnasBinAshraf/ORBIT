export const MAX_VOICE_SECONDS = 10 * 60

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const minutes = Math.floor(seconds / 60)

  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

// Most phone browsers cannot capture the screen.
export const canShareScreen = typeof navigator.mediaDevices?.getDisplayMedia === 'function'