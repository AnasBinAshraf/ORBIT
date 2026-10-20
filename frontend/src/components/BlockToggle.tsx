import { useState } from 'react'
import { useBlockStore } from '../store/block.store'
import { getApiError } from '../utils/getApiError'
import styles from '../styles/components/BlockToggle.module.css'

interface BlockToggleProps {
  userId: string
  isBlocked: boolean
  fullWidth?: boolean
}

export default function BlockToggle({ userId, isBlocked, fullWidth = false }: BlockToggleProps) {
  const blockUser = useBlockStore((s) => s.blockUser)
  const unblockUser = useBlockStore((s) => s.unblockUser)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleClick() {
    setBusy(true)
    setError('')

    try {
      await (isBlocked ? unblockUser(userId) : blockUser(userId))
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setBusy(false)
    }
  }

  const className = [styles.toggle, isBlocked ? styles.unblock : styles.block, fullWidth && styles.full]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={handleClick}>
        {isBlocked ? 'Unblock' : 'Block'}
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  )
}