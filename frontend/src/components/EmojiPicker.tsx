import { useEffect, useRef, useState } from 'react'
import { EMOJI_GROUPS } from '../utils/emojis'
import styles from '../styles/components/EmojiPicker.module.css'

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  disabled?: boolean
}

export default function EmojiPicker({ onSelect, disabled = false }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  // Close on outside click or Esc, but only listen while the picker is open.
  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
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

      {isOpen && (
        <div className={styles.popover} role="group" aria-label="Choose an emoji">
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
        </div>
      )}
    </div>
  )
}