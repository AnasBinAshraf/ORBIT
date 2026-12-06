import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, RefObject } from 'react'

export interface Position {
  x: number
  y: number
}

interface DraggableOptions {
  // CSS selector of something the window must never cover (the message box).
  avoidSelector?: string
  // While true (full screen), the window leaves its saved position alone.
  paused?: boolean
}

interface VisibleArea {
  left: number
  top: number
  right: number
  bottom: number
}

const KEY_STEP = 24
// Space kept between the window and the screen edges or the message box.
const EDGE_GAP = 8
// The window never shrinks below this, so its buttons always stay usable.
const MIN_HEIGHT = 140
// The message box grows while you type and the keyboard opens and closes,
// so the free space is re-checked now and then.
const REFRESH_MS = 400

const ARROW_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

// The part of the screen the window may use: what you can actually see
// (the phone keyboard makes it smaller), and everything above the message box.
function getVisibleArea(avoidSelector?: string): VisibleArea {
  const viewport = window.visualViewport
  const left = viewport?.offsetLeft ?? 0
  const top = viewport?.offsetTop ?? 0
  const width = viewport?.width ?? window.innerWidth
  const height = viewport?.height ?? window.innerHeight

  let bottom = top + height - EDGE_GAP

  const avoid = avoidSelector ? document.querySelector(avoidSelector) : null

  if (avoid) {
    const rect = avoid.getBoundingClientRect()
    // A message box that is hidden or scrolled off the top does not count.
    if (rect.height > 0 && rect.top > top) bottom = Math.min(bottom, rect.top - EDGE_GAP)
  }

  return {
    left: left + EDGE_GAP,
    top: top + EDGE_GAP,
    right: left + width - EDGE_GAP,
    bottom,
  }
}

// Lets an element be moved by dragging a handle (or with the arrow keys).
// Spread dragProps on the handle. Until the first move, position is null,
// so the element stays wherever its CSS put it.
// maxHeight is how tall the element may be so it never reaches the message box.
export function useDraggable(ref: RefObject<HTMLElement | null>, options: DraggableOptions = {}) {
  const { avoidSelector, paused = false } = options

  const [position, setPosition] = useState<Position | null>(null)
  const [maxHeight, setMaxHeight] = useState<number | null>(null)
  // The latest position, readable from timers and events without waiting for a render.
  const positionRef = useRef<Position | null>(null)
  // Where inside the element the pointer grabbed it, while a drag is active.
  const grabOffset = useRef<Position | null>(null)

  function commit(next: Position | null) {
    positionRef.current = next
    setPosition(next)
  }

  // Keeps the whole element inside the free area.
  const clamp = useCallback(
    (x: number, y: number): Position => {
      const area = getVisibleArea(avoidSelector)
      const box = ref.current?.getBoundingClientRect()
      const maxX = Math.max(area.left, area.right - (box?.width ?? 0))
      const maxY = Math.max(area.top, area.bottom - (box?.height ?? 0))

      return {
        x: Math.min(Math.max(area.left, x), maxX),
        y: Math.min(Math.max(area.top, y), maxY),
      }
    },
    [ref, avoidSelector],
  )

  // Moves the element back inside the free area and works out how tall it may be.
  const refresh = useCallback(() => {
    if (paused) return

    const box = ref.current?.getBoundingClientRect()
    if (!box) return

    const current = positionRef.current
    let top = box.top

    if (current) {
      const next = clamp(current.x, current.y)
      top = next.y

      if (next.x !== current.x || next.y !== current.y) {
        positionRef.current = next
        setPosition(next)
      }
    }

    const area = getVisibleArea(avoidSelector)
    const height = Math.max(MIN_HEIGHT, Math.floor(area.bottom - top))
    setMaxHeight((previous) => (previous === height ? previous : height))
  }, [ref, clamp, avoidSelector, paused])

  useEffect(() => {
    const frame = window.requestAnimationFrame(refresh)
    const timer = window.setInterval(refresh, REFRESH_MS)

    window.addEventListener('resize', refresh)
    window.visualViewport?.addEventListener('resize', refresh)
    window.visualViewport?.addEventListener('scroll', refresh)

    const observer = new ResizeObserver(refresh)
    if (ref.current) observer.observe(ref.current)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearInterval(timer)
      window.removeEventListener('resize', refresh)
      window.visualViewport?.removeEventListener('resize', refresh)
      window.visualViewport?.removeEventListener('scroll', refresh)
      observer.disconnect()
    }
  }, [refresh, ref])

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

    commit(clamp(event.clientX - offset.x, event.clientY - offset.y))
    refresh()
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
    commit(clamp(box.left + arrow[0] * KEY_STEP, box.top + arrow[1] * KEY_STEP))
    refresh()
  }

  return {
    position,
    maxHeight,
    dragProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown,
    },
  }
}