import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAnchoredPopup } from '../hooks/useAnchoredPopup'
import { EMOJI_GROUPS } from '../utils/emojis'
import styles from '../styles/components/EmojiPicker.module.css'

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  disabled?: boolean
}

export default function EmojiPicker({ onSelect, disabled = false }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  // The picker is drawn on top of the whole page, so no parent can cut it off.
  const popoverStyle = useAnchoredPopup({
    open: isOpen,
    anchorRef: triggerRef,
    placement: 'above',
    align: 'end',
    preferredWidth: 300,
    preferredMaxHeight: 280,
  })

  // Close on outside click or Esc, but only listen while the picker is open.
  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (wrapRef.current?.contains(target) || popoverRef.current?.contains(target)) return
      setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  function handleSelect(emoji: string) {
    onSelect(emoji)
    setIsOpen(false)
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={() => setIsOpen((open) => !open)}
        disabled={disabled}
        aria-label="Insert emoji"
        aria-expanded={isOpen}
        title="Insert emoji"
      >
        🙂
      </button>

      {isOpen &&
        popoverStyle &&
        createPortal(
          <div
            className={styles.popover}
            ref={popoverRef}
            style={popoverStyle}
            role="group"
            aria-label="Choose an emoji"
          >
            {EMOJI_GROUPS.map((group) => (
              <section key={group.label} className={styles.group}>
                <h3 className={styles.groupLabel}>{group.label}</h3>
                <div className={styles.grid}>
                  {group.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className={styles.item}
                      onClick={() => handleSelect(emoji)}
                      aria-label={emoji}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>,
          document.body,
        )}
    </div>
  )
}