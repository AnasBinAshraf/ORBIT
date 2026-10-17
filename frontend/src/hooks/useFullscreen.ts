import { useCallback, useEffect, useState } from 'react'
import type { RefObject } from 'react'

// Full screen for one element. The browser owns the state (Esc can exit it
// at any time), so we listen for changes instead of tracking our own clicks.
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const supported = document.fullscreenEnabled

  useEffect(() => {
    function sync() {
      setIsFullscreen(document.fullscreenElement !== null && document.fullscreenElement === ref.current)
    }

    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [ref])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }

    ref.current?.requestFullscreen().catch(() => {})
  }, [ref])

  return { isFullscreen, supported, toggleFullscreen }
}