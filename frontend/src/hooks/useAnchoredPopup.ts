import { useCallback, useLayoutEffect, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'

interface AnchoredPopupOptions {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  placement?: 'below' | 'above'
  align?: 'start' | 'end'
  preferredWidth: number
  preferredMaxHeight: number
  gap?: number
  margin?: number
}

// If the preferred side has less room than this, we try the other side.
const MIN_ROOM = 160

function sameStyle(a: CSSProperties | null, b: CSSProperties) {
  if (!a) return false

  const keys = Object.keys(b) as (keyof CSSProperties)[]
  return keys.length === Object.keys(a).length && keys.every((key) => a[key] === b[key])
}

/**
 * Works out where a popup should sit so it always stays inside the visible screen.
 * Use it together with createPortal(..., document.body) so no parent can clip the popup.
 * Returns null while closed (render nothing), or a style object for the popup.
 */
export function useAnchoredPopup({
  open,
  anchorRef,
  placement = 'below',
  align = 'end',
  preferredWidth,
  preferredMaxHeight,
  gap = 8,
  margin = 12,
}: AnchoredPopupOptions): CSSProperties | null {
  const [style, setStyle] = useState<CSSProperties | null>(null)

  const update = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return

    const rect = anchor.getBoundingClientRect()

    // The visual viewport is the part of the page you can actually see.
    // On phones it shrinks when the keyboard opens.
    const viewport = window.visualViewport
    const offsetLeft = viewport?.offsetLeft ?? 0
    const offsetTop = viewport?.offsetTop ?? 0
    const viewWidth = viewport?.width ?? window.innerWidth
    const viewHeight = viewport?.height ?? window.innerHeight

    const minX = offsetLeft + margin
    const maxX = offsetLeft + viewWidth - margin
    const minY = offsetTop + margin
    const maxY = offsetTop + viewHeight - margin

    const width = Math.min(preferredWidth, maxX - minX)
    const wantedLeft = align === 'end' ? rect.right - width : rect.left
    const left = Math.min(Math.max(wantedLeft, minX), maxX - width)

    const roomBelow = maxY - (rect.bottom + gap)
    const roomAbove = rect.top - gap - minY

    const useAbove =
      placement === 'above'
        ? roomAbove >= MIN_ROOM || roomAbove >= roomBelow
        : roomBelow < MIN_ROOM && roomAbove > roomBelow

    const next: CSSProperties = { position: 'fixed', left, width }

    if (useAbove) {
      next.bottom = document.documentElement.clientHeight - (rect.top - gap)
      next.maxHeight = Math.max(0, Math.min(preferredMaxHeight, roomAbove))
    } else {
      next.top = rect.bottom + gap
      next.maxHeight = Math.max(0, Math.min(preferredMaxHeight, roomBelow))
    }

    setStyle((previous) => (sameStyle(previous, next) ? previous : next))
  }, [anchorRef, placement, align, preferredWidth, preferredMaxHeight, gap, margin])

  useLayoutEffect(() => {
    if (!open) return

    update()

    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)

    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      window.visualViewport?.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('scroll', update)
    }
  }, [open, update])

  return open ? style : null
}