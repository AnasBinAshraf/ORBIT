import { useEffect, useRef, useState } from 'react'
import { useDraggable } from '../hooks/useDraggable'
import { useFullscreen } from '../hooks/useFullscreen'
import { voiceClient } from '../services/voice.service'
import { useAuthStore } from '../store/auth.store'
import { useVoiceStore } from '../store/voice.store'
import type { VoiceVideoSource } from '../types/voice'
import { canShareScreen } from '../utils/voice'
import { isDmCallKey } from '../utils/callKeys'
import styles from '../styles/components/VideoStage.module.css'
import Avatar from './Avatar'
import {
  CameraIcon,
  CameraOffIcon,
  LeaveCallIcon,
  MicIcon,
  MicOffIcon,
  ScreenShareIcon,
} from './Icons'

interface Tile {
  userId: string
  name: string
  // Null means no video: the tile shows the profile picture instead.
  source: VoiceVideoSource | null
  // Null for our own screen share (we describe it) and for people without video.
  stream: MediaStream | null
  avatar?: string | null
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

  let content
  if (tile.stream) {
    // Muted on purpose: the audio plays through its own element.
    content = <video ref={videoRef} className={videoClass} autoPlay playsInline muted />
  } else if (tile.source === 'screen') {
    content = <p className={styles.placeholder}>You are sharing your screen</p>
  } else {
    content = (
      <div className={styles.avatarBox}>
        <Avatar name={tile.name} src={tile.avatar} size="xl" />
      </div>
    )
  }

  return (
    <figure className={tileClass}>
      {content}
      <figcaption className={styles.caption}>
        {caption}
        {level > 0 && <span className={styles.srOnly}> (speaking)</span>}
      </figcaption>
    </figure>
  )
}

// The single call window. It shows only controls for a voice call and
// adds the video tiles while anyone has a camera or screen on.
export default function VideoStage() {
  const status = useVoiceStore((s) => s.status)
  const channelId = useVoiceStore((s) => s.activeChannelId)
  const channelName = useVoiceStore((s) => s.activeChannelName)
  const participants = useVoiceStore((s) => s.participants)
  const myVideo = useVoiceStore((s) => s.video)
  const muted = useVoiceStore((s) => s.muted)
  const localStream = useVoiceStore((s) => s.localVideoStream)
  const remoteStreams = useVoiceStore((s) => s.remoteVideoStreams)
  const me = useAuthStore((s) => s.user?._id)

  const stageRef = useRef<HTMLElement>(null)
  const [minimized, setMinimized] = useState(false)
  const [notice, setNotice] = useState('')
  const { position, dragProps } = useDraggable(stageRef)
  const { isFullscreen, supported, toggleFullscreen } = useFullscreen(stageRef)

  const connected = status === 'connected'
  const people = channelId ? (participants[channelId] ?? []) : []
  const anyVideo = Boolean(myVideo) || people.some((person) => person.video)
  // Full screen keeps the tiles, so turning a camera off there doesn't leave it blank.
  const showVideo = connected && (anyVideo || isFullscreen)

  const tiles: Tile[] = []
  const self = people.find((person) => person.userId === me)

  if (me) {
    tiles.push({
      userId: me,
      name: 'You',
      source: myVideo,
      stream: myVideo === 'camera' ? localStream : null,
      avatar: self?.avatar,
      isSelf: true,
    })
  }

  for (const person of people) {
    if (person.userId === me) continue

    const stream = person.video ? (remoteStreams[person.userId] ?? null) : null

    tiles.push({
      userId: person.userId,
      name: person.displayName,
      source: stream ? (person.video ?? null) : null,
      stream,
      avatar: person.avatar,
      isSelf: false,
    })
  }

  const collapsed = minimized && !isFullscreen
  const stageClass = [styles.stage, showVideo && !collapsed && styles.withVideo]
    .filter(Boolean)
    .join(' ')
  // The stored position only applies to the floating window, not to full screen.
  const stageStyle =
    position && !isFullscreen ? { left: position.x, top: position.y, right: 'auto' } : undefined

  const micLabel = muted ? 'You are muted. Click to unmute.' : 'Mute your microphone'
  const cameraLabel =
    myVideo === 'camera' ? 'Your camera is on. Click to stop.' : 'Turn on your camera'
  const screenLabel =
    myVideo === 'screen' ? 'You are sharing your screen. Click to stop.' : 'Share your screen'

  function handleScreenShare() {
    if (canShareScreen) voiceClient.toggleScreenShare()
    else setNotice("Screen sharing isn't supported on this browser.")
  }

  const countLabel = tiles.length === 1 ? '1 person' : `${tiles.length} people`
  const leaveLabel = isDmCallKey(channelId) ? 'Leave the call' : 'Leave the voice channel'
  return (
    <section ref={stageRef} className={stageClass} style={stageStyle} aria-label="Call">
      <header
        className={styles.header}
        title={isFullscreen ? undefined : 'Drag to move'}
        tabIndex={isFullscreen ? undefined : 0}
        {...(isFullscreen ? {} : dragProps)}
      >
        <div className={styles.heading}>
          <h2 className={styles.title}>
            <span aria-hidden="true">⠿ </span>
            {channelName}
          </h2>
          <p className={styles.subtitle}>
            {connected ? `Voice connected · ${countLabel}` : 'Connecting…'}
          </p>
        </div>

        <div className={styles.actions}>
          {!isFullscreen && (
            <button
              type="button"
              className={styles.control}
              onClick={() => setMinimized((value) => !value)}
              aria-expanded={!minimized}
              aria-label={minimized ? 'Expand call window' : 'Minimize call window'}
            >
              {minimized ? '▢' : '—'}
            </button>
          )}
          {supported && showVideo && !collapsed && (
            <button
              type="button"
              className={styles.control}
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            >
              {isFullscreen ? '✕' : '⛶'}
            </button>
          )}
        </div>
      </header>

      {showVideo && !collapsed && (
        <div className={styles.grid}>
          {tiles.map((tile) => (
            <VideoTile key={tile.userId} tile={tile} />
          ))}
        </div>
      )}

      {notice && !collapsed && (
        <p className={styles.notice} role="status">
          {notice}
          <button type="button" className={styles.control} onClick={() => setNotice('')}>
            OK
          </button>
        </p>
      )}

      <div className={styles.callBar} role="group" aria-label="Call controls">
        <button
          type="button"
          className={muted ? `${styles.callButton} ${styles.callMuted}` : styles.callButton}
          onClick={voiceClient.toggleMute}
          disabled={!connected}
          title={micLabel}
          aria-label={micLabel}
        >
          {muted ? <MicOffIcon /> : <MicIcon />}
        </button>
        {!collapsed && (
          <>
            <button
              type="button"
              className={
                myVideo === 'camera'
                  ? `${styles.callButton} ${styles.callCameraOn}`
                  : styles.callButton
              }
              onClick={voiceClient.toggleCamera}
              disabled={!connected}
              title={cameraLabel}
              aria-label={cameraLabel}
            >
              {myVideo === 'camera' ? <CameraIcon /> : <CameraOffIcon />}
            </button>
            <button
              type="button"
              className={
                myVideo === 'screen'
                  ? `${styles.callButton} ${styles.callScreenOn}`
                  : styles.callButton
              }
              onClick={handleScreenShare}
              disabled={!connected}
              title={screenLabel}
              aria-label={screenLabel}
            >
              <ScreenShareIcon />
            </button>
          </>
        )}
        <button
          type="button"
          className={`${styles.callButton} ${styles.callLeave}`}
          onClick={voiceClient.leave}
          title={leaveLabel}
          aria-label={leaveLabel}
        >
          <LeaveCallIcon />
        </button>
      </div>
    </section>
  )
}