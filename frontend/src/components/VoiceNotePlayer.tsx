import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, SyntheticEvent } from 'react'
import { formatDuration } from '../utils/voice'
import styles from '../styles/components/VoiceNotePlayer.module.css'

interface VoiceNotePlayerProps {
  url: string
  duration: number
  waveform?: number[]
}

const SEEK_STEP = 5
const MIN_BAR_HEIGHT = 14

let activeAudio: HTMLAudioElement | null = null

export default function VoiceNotePlayer({ url, duration, waveform }: VoiceNotePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [failed, setFailed] = useState(false)

  const total = Math.max(duration, 1)
  const progress = Math.min(1, position / total)
  const shown = playing || position > 0 ? position : duration
  const bars = waveform?.length ? waveform : null
  const playedBars = bars ? Math.round(progress * bars.length) : 0

  useEffect(() => {
    const audio = audioRef.current

    return () => audio?.pause()
  }, [])

  function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return

    if (audio.paused) {
      setFailed(false)
      void audio.play().catch(() => undefined)
    } else {
      audio.pause()
    }
  }

  function handlePlay(event: SyntheticEvent<HTMLAudioElement>) {
    const audio = event.currentTarget

    if (activeAudio && activeAudio !== audio) activeAudio.pause()

    activeAudio = audio
    setPlaying(true)
  }

  function handleEnded(event: SyntheticEvent<HTMLAudioElement>) {
    event.currentTarget.currentTime = 0
    setPlaying(false)
    setPosition(0)
  }

  function seekTo(seconds: number) {
    const audio = audioRef.current
    if (!audio) return

    const next = Math.min(total, Math.max(0, seconds))

    audio.currentTime = next
    setPosition(next)
  }

  function handleTrackClick(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()

    seekTo(((event.clientX - box.left) / box.width) * total)
  }

  function handleTrackKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowRight') seekTo(position + SEEK_STEP)
    else if (event.key === 'ArrowLeft') seekTo(position - SEEK_STEP)
    else return

    event.preventDefault()
  }

  return (
    <div className={styles.player}>
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onPlay={handlePlay}
        onPause={() => setPlaying(false)}
        onEnded={handleEnded}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onError={() => setFailed(true)}
      />

      <button
        type="button"
        className={styles.play}
        onClick={togglePlayback}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          {playing ? (
            <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
          ) : (
            <path d="M8 5v14l11-7z" />
          )}
        </svg>
      </button>

      <div
        className={bars ? `${styles.track} ${styles.waveTrack}` : styles.track}
        role="slider"
        tabIndex={0}
        aria-label="Seek voice message"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${formatDuration(position)} of ${formatDuration(total)}`}
        onClick={handleTrackClick}
        onKeyDown={handleTrackKeyDown}
      >
        {bars ? (
          <div className={styles.bars} aria-hidden="true">
            {bars.map((value, index) => (
              <span
                key={index}
                className={index < playedBars ? styles.barPlayed : styles.bar}
                style={{ height: `${Math.max(MIN_BAR_HEIGHT, value)}%` }}
              />
            ))}
          </div>
        ) : (
          <>
            <span className={styles.rail} />
            <span className={styles.fill} style={{ width: `${progress * 100}%` }} />
            <span className={styles.knob} style={{ left: `${progress * 100}%` }} />
          </>
        )}
      </div>

      <span className={failed ? styles.failed : styles.time}>
        {failed ? 'Cannot play' : formatDuration(shown)}
      </span>
    </div>
  )
}