import { useEffect } from 'react'
import type { RefObject } from 'react'

/** Tilts an element slightly toward the mouse. Does nothing on touch or reduced motion. */
export function useLogoTilt(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = ref.current
    if (!node) return

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reduceMotion) return

    let frame = 0

    function onMove(event: PointerEvent) {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth) * 2 - 1
        const y = (event.clientY / window.innerHeight) * 2 - 1
        node!.style.setProperty('--tilt-y', `${x * 10}deg`)
        node!.style.setProperty('--tilt-x', `${-y * 8}deg`)
      })
    }

    function reset() {
      node!.style.setProperty('--tilt-y', '0deg')
      node!.style.setProperty('--tilt-x', '0deg')
    }

    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', reset)
    }
  }, [ref])
}