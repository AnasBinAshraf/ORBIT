import { voiceClient } from '../services/voice.service'
import { useVoiceStore } from '../store/voice.store'
import styles from '../styles/components/VoiceControls.module.css'
import VideoStage from './VideoStage'

// Phones and some browsers cannot capture the screen.
const canShareScreen = typeof navigator.mediaDevices?.getDisplayMedia === 'function'

export default function VoiceControls() {
  const status = useVoiceStore((s) => s.status)
  const channelName = useVoiceStore((s) => s.activeChannelName)
  const muted = useVoiceStore((s) => s.muted)
  const video = useVoiceStore((s) => s.video)
  const error = useVoiceStore((s) => s.error)
  const setError = useVoiceStore((s) => s.setError)

  const showBar = status !== 'idle' || error !== ''

  return (
    <>
      <VideoStage />

      {showBar && (
        <div className={styles.bar} role="region" aria-label="Voice controls">
          {error && (
            <p className={styles.error} role="alert">
              {error}
              <button type="button" className={styles.dismiss} onClick={() => setError('')}>
                Dismiss
              </button>
            </p>
          )}

          {status !== 'idle' && (
            <>
              <p className={styles.status}>
                <span
                  className={status === 'connected' ? styles.dotLive : styles.dotPending}
                  aria-hidden="true"
                />
                {status === 'connecting'
                  ? `Connecting to ${channelName}…`
                  : `Voice connected · ${channelName}`}
              </p>

              <div className={styles.actions}>
                <button
                  type="button"
                  className={muted ? `${styles.button} ${styles.muted}` : styles.button}
                  onClick={voiceClient.toggleMute}
                  disabled={status !== 'connected'}
                  aria-pressed={muted}
                  title={muted ? 'You are muted. Click to unmute.' : 'Mute your microphone'}
                >
                  {muted ? 'Unmute' : 'Mute'}
                </button>
                <button
                  type="button"
                  className={
                    video === 'camera' ? `${styles.button} ${styles.cameraOn}` : styles.button
                  }
                  onClick={voiceClient.toggleCamera}
                  disabled={status !== 'connected'}
                  aria-pressed={video === 'camera'}
                  title={video === 'camera' ? 'Your camera is on. Click to stop.' : 'Turn on your camera'}
                >
                  {video === 'camera' ? 'Stop camera' : 'Camera'}
                </button>
                {canShareScreen && (
                  <button
                    type="button"
                    className={
                      video === 'screen' ? `${styles.button} ${styles.screenOn}` : styles.button
                    }
                    onClick={voiceClient.toggleScreenShare}
                    disabled={status !== 'connected'}
                    aria-pressed={video === 'screen'}
                    title={
                      video === 'screen'
                        ? 'You are sharing your screen. Click to stop.'
                        : 'Share your screen'
                    }
                  >
                    {video === 'screen' ? 'Stop sharing' : 'Share screen'}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.leave}
                  onClick={voiceClient.leave}
                  title="Leave the voice channel"
                >
                  Leave
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}