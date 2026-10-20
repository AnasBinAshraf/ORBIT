import { useState } from 'react'
import { useBlockStore } from '../store/block.store'
import { useConversationStore } from '../store/conversation.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/RequestActions.module.css'

interface RequestActionsProps {
  conversationId: string
  userId?: string
}

export default function RequestActions({ conversationId, userId }: RequestActionsProps) {
  const acceptRequest = useConversationStore((s) => s.acceptRequest)
  const declineRequest = useConversationStore((s) => s.declineRequest)
  const blockUser = useBlockStore((s) => s.blockUser)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')

    try {
      await action()
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={styles.accept}
        disabled={busy}
        onClick={() => run(() => acceptRequest(conversationId))}
      >
        Accept
      </button>
      <button
        type="button"
        className={styles.decline}
        disabled={busy}
        onClick={() => run(() => declineRequest(conversationId))}
      >
        Decline
      </button>
      {userId && (
        <button
          type="button"
          className={styles.block}
          disabled={busy}
          onClick={() => run(() => blockUser(userId))}
        >
          Block
        </button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}