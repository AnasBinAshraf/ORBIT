import { useEffect } from 'react'
import { useCallTones } from '../hooks/useCallTones'
import { callClient } from '../services/call.service'
import { useCallStore } from '../store/call.store'
import styles from '../styles/components/CallPrompts.module.css'
import Avatar from './Avatar'

const NOTICE_MS = 5000

export default function CallPrompts() {
  const incoming = useCallStore((s) => s.incoming)
  const outgoing = useCallStore((s) => s.outgoing)
  const notice = useCallStore((s) => s.notice)
  const setNotice = useCallStore((s) => s.setNotice)

  useCallTones()

  useEffect(() => {
    if (!notice) return

    const timer = setTimeout(() => setNotice(''), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice, setNotice])

  return (
    <>
      {incoming && (
        <div className={styles.backdrop}>
          <section className={styles.modal} role="alertdialog" aria-label="Incoming call">
            <Avatar name={incoming.caller.displayName} src={incoming.caller.avatar} size="xl" />
            <h2 className={styles.name}>{incoming.caller.displayName}</h2>
            <p className={styles.kind}>
              Incoming {incoming.video ? 'video' : 'voice'} call&hellip;
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.action} ${styles.decline}`}
                onClick={callClient.decline}
              >
                Decline
              </button>
              <button
                type="button"
                className={`${styles.action} ${styles.accept}`}
                onClick={callClient.accept}
                autoFocus
              >
                Accept
              </button>
            </div>
          </section>
        </div>
      )}

      {outgoing && (
        <div className={styles.calling} role="status">
          <span>Calling {outgoing.peerName}&hellip;</span>
          <button type="button" className={styles.cancel} onClick={callClient.cancel}>
            Cancel
          </button>
        </div>
      )}

      {notice && !outgoing && !incoming && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}
    </>
  )
}