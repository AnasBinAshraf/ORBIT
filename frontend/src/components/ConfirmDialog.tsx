import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { useConfirmStore } from '../store/confirm.store'
import Button from './Button'
import styles from '../styles/components/ConfirmDialog.module.css'

export default function ConfirmDialog() {
  const options = useConfirmStore((state) => state.options)
  const answer = useConfirmStore((state) => state.answer)
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const bodyId = useId()

  useEffect(() => {
    if (!options) return

    const opener = document.activeElement as HTMLElement | null
    dialogRef.current?.querySelector('button')?.focus()

    return () => opener?.focus()
  }, [options])

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) answer(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      answer(false)
      return
    }

    if (event.key !== 'Tab') return

    const buttons = dialogRef.current?.querySelectorAll('button')
    if (!buttons || buttons.length === 0) return

    const first = buttons[0]
    const last = buttons[buttons.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!options) return null

  const { title, message, confirmLabel = 'Confirm', tone = 'default' } = options

  return (
    <div className={styles.backdrop} onMouseDown={handleBackdropMouseDown}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p id={bodyId} className={styles.message}>
          {message}
        </p>
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={() => answer(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={() => answer(true)}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}