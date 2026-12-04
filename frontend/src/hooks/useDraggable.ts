import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, RefObject } from 'react'

export interface Position {
  x: number
  y: number
}

const KEY_STEP = 24
const PHONE_WIDTH = 700
// Space kept free at the bottom of phones for the message box.
const PHONE_BOTTOM_SPACE = 88

const ARROW_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

// Lets an element be moved by dragging a handle (or with the arrow keys).
// Spread dragProps on the handle. Until the first move, position is null,
// so the element stays wherever its CSS put it.
export function useDraggable(ref: RefObject<HTMLElement | null>) {
  const [position, setPosition] = useState<Position | null>(null)
  // Where inside the element the pointer grabbed it, while a drag is active.
  const grabOffset = useRef<Position | null>(null)

  // Keeps the whole element inside the viewport.
  const clamp = useCallback(
    (x: number, y: number): Position => {
      const box = ref.current?.getBoundingClientRect()
      const bottomSpace = window.innerWidth <= PHONE_WIDTH ? PHONE_BOTTOM_SPACE : 0
      const maxX = Math.max(0, window.innerWidth - (box?.width ?? 0))
      const maxY = Math.max(0, window.innerHeight - (box?.height ?? 0) - bottomSpace)

      return { x: Math.min(Math.max(0, x), maxX), y: Math.min(Math.max(0, y), maxY) }
    },
    [ref],
  )

  // A smaller screen or a bigger element must not leave it stranded off-screen.
  useEffect(() => {
    function keepInside() {
      setPosition((current) => (current ? clamp(current.x, current.y) : current))
    }

    window.addEventListener('resize', keepInside)

    const observer = new ResizeObserver(keepInside)
    if (ref.current) observer.observe(ref.current)

    return () => {
      window.removeEventListener('resize', keepInside)
      observer.disconnect()
    }
  }, [clamp, ref])

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // Buttons inside the handle must keep working as buttons.
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return

    const box = ref.current?.getBoundingClientRect()
    if (!box) return

    grabOffset.current = { x: event.clientX - box.left, y: event.clientY - box.top }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const offset = grabOffset.current
    if (!offset) return

    setPosition(clamp(event.clientX - offset.x, event.clientY - offset.y))
  }

  function endDrag() {
    grabOffset.current = null
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.target !== event.currentTarget) return

    const arrow = ARROW_KEYS[event.key] as [number, number] | undefined
    const box = ref.current?.getBoundingClientRect()
    if (!arrow || !box) return

    event.preventDefault()
    setPosition(clamp(box.left + arrow[0] * KEY_STEP, box.top + arrow[1] * KEY_STEP))
  }

  return {
    position,
    dragProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown,
    },
  }
}