import { useEffect, useState } from 'react'
import { useAuthStore } from '../store/auth.store'
import { confirmAction } from '../store/confirm.store'
import { useMessageStore } from '../store/message.store'
import { useSelectionStore } from '../store/selection.store'
import { getApiError } from '../utils/getApiError'
import { canDeleteMessage } from '../utils/messageAccess'
import type { MessageScope } from '../types/message'
import styles from '../styles/components/SelectionBar.module.css'

interface SelectionBarProps {
  scope: MessageScope
  isStaff: boolean
  canManagePolls?: boolean
}

type PendingAction = 'everyone' | 'me' | null

function ActiveSelectionBar({ scope, isStaff, canManagePolls = false }: SelectionBarProps) {
  const currentUserId = useAuthStore((s) => s.user?._id)
  const messages = useMessageStore((s) => s.messages)
  const bulkDelete = useMessageStore((s) => s.bulkDelete)
  const hideMessages = useMessageStore((s) => s.hideMessages)
  const selectedIds = useSelectionStore((s) => s.selectedIds)
  const selectAll = useSelectionStore((s) => s.selectAll)
  const drop = useSelectionStore((s) => s.drop)
  const clear = useSelectionStore((s) => s.clear)

  const [pending, setPending] = useState<PendingAction>(null)
  const [error, setError] = useState('')

  const isBusy = pending !== null

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') clear()
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [clear])

  const chosen = new Set(selectedIds)
  const selected = messages.filter((m) => chosen.has(m._id))
  const deletable = selected.filter((m) =>
    canDeleteMessage(m, { currentUserId, isStaff, canManagePolls }),
  )

  let label = 'Delete for everyone'
  if (pending === 'everyone') label = 'Deleting...'
  else if (deletable.length !== selected.length) {
    label = `Delete for everyone (${deletable.length} of ${selected.length})`
  }

  async function handleDelete() {
    if (isBusy || deletable.length === 0) return

    const noun = deletable.length === 1 ? 'message' : 'messages'
    const confirmed = await confirmAction({
      title: `Delete ${noun}`,
      message: `Delete ${deletable.length} ${noun} for everyone? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    setPending('everyone')
    setError('')

    try {
      const result = await bulkDelete(
        scope,
        deletable.map((m) => m._id),
      )

      if (result.skipped > 0) {
        drop([...result.deleted.map((m) => m._id), ...result.removed])
        setError(`${result.skipped} could not be deleted`)
      } else {
        clear()
      }
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setPending(null)
    }
  }

  async function handleHide() {
    if (isBusy || selected.length === 0) return

    const noun = selected.length === 1 ? 'message' : 'messages'
    const pronoun = selected.length === 1 ? 'it' : 'them'
    const confirmed = await confirmAction({
      title: `Delete ${noun} for you`,
      message: `Delete ${selected.length} ${noun} for you? Everyone else will still see ${pronoun}.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    setPending('me')
    setError('')

    try {
      await hideMessages(
        scope,
        selected.map((m) => m._id),
      )
      clear()
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setPending(null)
    }
  }

  return (
    <div className={styles.bar} role="toolbar" aria-label="Message selection">
      <span className={styles.count} aria-live="polite">
        {selected.length} selected
      </span>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => selectAll(messages.map((m) => m._id))}
        >
          Select all loaded
        </button>
        <button type="button" className={styles.textButton} onClick={clear}>
          Cancel
        </button>
        <button
          type="button"
          className={styles.textButton}
          onClick={handleHide}
          disabled={isBusy || selected.length === 0}
        >
          {pending === 'me' ? 'Deleting...' : 'Delete for me'}
        </button>
        <button
          type="button"
          className={styles.deleteButton}
          onClick={handleDelete}
          disabled={isBusy || deletable.length === 0}
        >
          {label}
        </button>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default function SelectionBar(props: SelectionBarProps) {
  const isSelecting = useSelectionStore((s) => s.isSelecting)

  return isSelecting ? <ActiveSelectionBar {...props} /> : null
}