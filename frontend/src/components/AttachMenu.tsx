import { useEffect, useRef, useState } from 'react'
import styles from '../styles/components/AttachMenu.module.css'

interface AttachMenuProps {
  onUpload: () => void
  onPoll?: () => void
  disabled?: boolean
}

export default function AttachMenu({ onUpload, onPoll, disabled = false }: AttachMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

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
    if (onPoll) setIsOpen((open) => !open)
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
        aria-label={onPoll ? 'Add to message' : 'Attach an image or PDF'}
        aria-haspopup={onPoll ? 'menu' : undefined}
        aria-expanded={onPoll ? isOpen : undefined}
        title={onPoll ? 'Add to message' : 'Attach an image or PDF'}
      >
        +
      </button>

      {isOpen && onPoll && (
        <div className={styles.menu} role="menu">
          <button type="button" role="menuitem" className={styles.item} onClick={() => choose(onUpload)}>
            Upload file
          </button>
          <button type="button" role="menuitem" className={styles.item} onClick={() => choose(onPoll)}>
            Create poll
          </button>
        </div>
      )}
    </div>
  )
}