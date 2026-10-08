import { useState } from 'react'
import { getInviteCode } from '../services/community.service'
import { getApiError } from '../utils/getApiError'
import Button from './Button'
import styles from '../styles/components/InviteCode.module.css'

interface InviteCodeProps {
  communityId: string
}

export default function InviteCode({ communityId }: InviteCodeProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  async function handleShow() {
    setLoading(true)
    setError('')

    try {
      setCode(await getInviteCode(communityId))
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy. Select the code and copy it manually.')
    }
  }

  if (!code) {
    return (
      <div className={styles.wrapper}>
        <Button type="button" variant="ghost" onClick={handleShow} loading={loading}>
          Show invite code
        </Button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
    )
  }

  return (
    <div className={styles.wrapper}>
      <p className={styles.label}>Invite code</p>
      <div className={styles.row}>
        <code className={styles.code}>{code}</code>
        <button type="button" className={styles.copyButton} onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  )
}