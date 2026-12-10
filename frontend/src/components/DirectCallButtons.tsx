import { callClient } from '../services/call.service'
import { useCallStore } from '../store/call.store'
import { useVoiceStore } from '../store/voice.store'
import styles from '../styles/components/DirectCallButtons.module.css'
import { dmCallKey } from '../utils/callKeys'

interface DirectCallButtonsProps {
  conversationId: string
  peerName: string
}

export default function DirectCallButtons({ conversationId, peerName }: DirectCallButtonsProps) {
  const running = useCallStore((s) => Boolean(s.active[conversationId]))
  const ringing = useCallStore((s) => Boolean(s.incoming || s.outgoing))
  const inThisCall = useVoiceStore((s) => s.activeChannelId === dmCallKey(conversationId))
  const inAnotherCall = useVoiceStore((s) => s.status !== 'idle')

  // The call window already has the controls.
  if (inThisCall) return null

  // The call is still running after we left it.
  if (running) {
    return (
      <button
        type="button"
        className={styles.rejoin}
        onClick={() => void callClient.rejoin(conversationId, peerName)}
      >
        Rejoin call
      </button>
    )
  }

  const disabled = ringing || inAnotherCall
  const hint = inAnotherCall ? 'Leave your current call first' : undefined

  return (
    <div className={styles.group} role="group" aria-label="Start a call">
      <button
        type="button"
        className={styles.button}
        disabled={disabled}
        title={hint ?? `Voice call ${peerName}`}
        onClick={() => void callClient.invite(conversationId, false, peerName)}
      >
        Call
      </button>
      <button
        type="button"
        className={styles.button}
        disabled={disabled}
        title={hint ?? `Video call ${peerName}`}
        onClick={() => void callClient.invite(conversationId, true, peerName)}
      >
        Video
      </button>
    </div>
  )
}