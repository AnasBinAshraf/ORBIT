import { useEffect, useRef, useState } from 'react'
import styles from '../styles/components/AttachMenu.module.css'

interface AttachMenuProps {
  onUpload: () => void
  onPoll?: () => void
  onSchedule?: () => void
  disabled?: boolean
}

export default function AttachMenu({
  onUpload,
  onPoll,
  onSchedule,
  disabled = false,
}: AttachMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const hasMenu = Boolean(onPoll || onSchedule)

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

  function handleClick() {
    if (hasMenu) setIsOpen((open) => !open)
    else onUpload()
  }

  function choose(action: () => void) {
    setIsOpen(false)
    action()
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={handleClick}
        disabled={disabled}
        aria-label={hasMenu ? 'Add to message' : 'Attach an image or PDF'}
        aria-haspopup={hasMenu ? 'menu' : undefined}
        aria-expanded={hasMenu ? isOpen : undefined}
        title={hasMenu ? 'Add to message' : 'Attach an image or PDF'}
      >
        <span className={styles.plus} aria-hidden="true">
          +
        </span>
        <span className={styles.label}>Add</span>
      </button>

      {isOpen && hasMenu && (
        <div className={styles.menu} role="menu">
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            onClick={() => choose(onUpload)}
          >
            Upload file
          </button>
          {onPoll && (
            <button
              type="button"
              role="menuitem"
              className={styles.item}
              onClick={() => choose(onPoll)}
            >
              Create poll
            </button>
          )}
          {onSchedule && (
            <button
              type="button"
              role="menuitem"
              className={styles.item}
              onClick={() => choose(onSchedule)}
            >
              Find a time
            </button>
          )}
        </div>
      )}
    </div>
  )
}