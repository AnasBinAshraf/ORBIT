import { useEffect, useRef, useState } from 'react'
import { useDraggable } from '../hooks/useDraggable'
import { useFullscreen } from '../hooks/useFullscreen'
import { useAuthStore } from '../store/auth.store'
import { useVoiceStore } from '../store/voice.store'
import type { VoiceVideoSource } from '../types/voice'
import styles from '../styles/components/VideoStage.module.css'

interface Tile {
  userId: string
  name: string
  source: VoiceVideoSource
  // Null only for our own screen share, which we describe instead of mirroring.
  stream: MediaStream | null
  isSelf: boolean
}

function VideoTile({ tile }: { tile: Tile }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const level = useVoiceStore((s) => s.speaking[tile.userId] ?? 0)

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = tile.stream
  }, [tile.stream])

  const caption = tile.source === 'screen' ? `${tile.name} · screen` : tile.name
  const videoClass = [
    styles.video,
    tile.source === 'screen' && styles.screen,
    tile.isSelf && tile.source === 'camera' && styles.mirrored,
  ]
    .filter(Boolean)
    .join(' ')
  const tileClass =
    level > 0 ? `${styles.tile} ${styles.speaking} ${styles[`level${level}`]}` : styles.tile

  return (
    <figure className={tileClass}>
      {tile.stream ? (
        // Muted on purpose: the audio plays through its own element.
        <video ref={videoRef} className={videoClass} autoPlay playsInline muted />
      ) : (
        <p className={styles.placeholder}>You are sharing your screen</p>
      )}
      <figcaption className={styles.caption}>
        {caption}
        {level > 0 && <span className={styles.srOnly}> (speaking)</span>}
      </figcaption>
    </figure>
  )
}

export default function VideoStage() {
  const status = useVoiceStore((s) => s.status)
  const channelId = useVoiceStore((s) => s.activeChannelId)
  const channelName = useVoiceStore((s) => s.activeChannelName)
  const participants = useVoiceStore((s) => s.participants)
  const myVideo = useVoiceStore((s) => s.video)
  const localStream = useVoiceStore((s) => s.localVideoStream)
  const remoteStreams = useVoiceStore((s) => s.remoteVideoStreams)
  const me = useAuthStore((s) => s.user?._id)

  const stageRef = useRef<HTMLElement>(null)
  const [minimized, setMinimized] = useState(false)
  const { position, dragProps } = useDraggable(stageRef)
  const { isFullscreen, supported, toggleFullscreen } = useFullscreen(stageRef)

  if (status !== 'connected' || !channelId) return null

  const tiles: Tile[] = []

  if (myVideo && me) {
    tiles.push({
      userId: me,
      name: 'You',
      source: myVideo,
      stream: myVideo === 'camera' ? localStream : null,
      isSelf: true,
    })
  }

  for (const person of participants[channelId] ?? []) {
    const stream = remoteStreams[person.userId]

    if (person.userId === me || !person.video || !stream) continue

    tiles.push({
      userId: person.userId,
      name: person.displayName,
      source: person.video,
      stream,
      isSelf: false,
    })
  }

  if (tiles.length === 0) return null

  // Full screen always shows the videos; minimizing only applies to the floating window.
  const collapsed = minimized && !isFullscreen
  const stageClass = collapsed ? `${styles.stage} ${styles.minimized}` : styles.stage
  // The stored position only applies to the floating window, not to full screen.
  const stageStyle =
    position && !isFullscreen ? { left: position.x, top: position.y, right: 'auto' } : undefined

  return (
    <section ref={stageRef} className={stageClass} style={stageStyle} aria-label="Video">
      <header
        className={styles.header}
        title={isFullscreen ? undefined : 'Drag to move'}
        tabIndex={isFullscreen ? undefined : 0}
        {...(isFullscreen ? {} : dragProps)}
      >
        <h2 className={styles.title}>
          {channelName} · {tiles.length === 1 ? '1 video' : `${tiles.length} videos`}
        </h2>

        <div className={styles.actions}>
          {!isFullscreen && (
            <button
              type="button"
              className={styles.control}
              onClick={() => setMinimized((value) => !value)}
              aria-expanded={!minimized}
            >
              {minimized ? 'Expand' : 'Minimize'}
            </button>
          )}
          {supported && (
            <button type="button" className={styles.control} onClick={toggleFullscreen}>
              {isFullscreen ? 'Exit full screen' : 'Full screen'}
            </button>
          )}
        </div>
      </header>

      {!collapsed && (
        <div className={styles.grid}>
          {tiles.map((tile) => (
            <VideoTile key={tile.userId} tile={tile} />
          ))}
        </div>
      )}
    </section>
  )
}