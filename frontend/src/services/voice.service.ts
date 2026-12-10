import { socket } from './socket'
import { emitWithAck } from './socketAck'
import { useVoiceStore } from '../store/voice.store'
import type { VoiceParticipant, VoiceVideoSource } from '../types/voice'
import { useAuthStore } from '../store/auth.store'
import { dmCallKey, isDmCallKey } from '../utils/callKeys'
import { stopWatchingAll, stopWatchingSpeaker, watchSpeaking } from './voiceActivity'

// STUN is enough on localhost and most home networks.
// Strict NATs need a TURN relay, which we add at deployment.
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

// Every viewer gets their own copy of our video (mesh), so keep it modest.
const CAMERA_CONSTRAINTS: MediaTrackConstraints = {
  width: { ideal: 960 },
  height: { ideal: 540 },
  frameRate: { ideal: 24 },
}
const SCREEN_CONSTRAINTS: MediaTrackConstraints = { frameRate: { ideal: 15 } }

type SignalData =
  | { type: 'offer'; sdp: string }
  | { type: 'answer'; sdp: string }
  | { type: 'candidate'; candidate: RTCIceCandidateInit }

interface SignalEvent {
  channelId: string
  from: string
  data: SignalData
}

interface MediaStateEvent {
  channelId: string
  userId: string
  video: VoiceVideoSource | null
}

interface JoinResponse {
  ok: boolean
  error?: string
  peers?: VoiceParticipant[]
}

interface Peer {
  connection: RTCPeerConnection
  audio: HTMLAudioElement
  // ICE candidates can arrive before the offer is applied; they wait here.
  pendingCandidates: RTCIceCandidateInit[]
  // Perfect negotiation: when two offers collide, the polite side backs down.
  polite: boolean
  makingOffer: boolean
  ignoreOffer: boolean
  hasLocalTracks: boolean
  // The slot that carries our camera or screen to this person.
  video: RTCRtpTransceiver | null
}

export interface JoinOptions {
  communityId: string
  channelId: string
  channelName: string
}

// Everything join needs, whether the target is a community channel or a DM call.
interface JoinTarget {
  communityId: string | null
  // Community channel id, or dm:<conversationId>.
  channelId: string
  channelName: string
  // What the server needs to find the room.
  payload: Record<string, string>
  // Turn the camera on once connected (video calls).
  withVideo?: boolean
}

let localStream: MediaStream | null = null
let videoTrack: MediaStreamTrack | null = null
let currentChannelId: string | null = null
const peers = new Map<string, Peer>()

// Bumped on every join/teardown so a slow join that was cancelled can tell.
let attempt = 0

// Blocks a second camera or screen request while the browser prompt is open.
let startingVideo = false

function store() {
  return useVoiceStore.getState()
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

function sendSignal(to: string, data: SignalData) {
  if (!currentChannelId) return
  socket.emit('voice:signal', { channelId: currentChannelId, to, data })
}

function describeMicError(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return 'Microphone access was blocked. Allow it in your browser and try again.'
    }
    if (error.name === 'NotFoundError') return 'No microphone was found.'
  }

  return 'Could not start your microphone.'
}

function describeVideoError(error: unknown, source: VoiceVideoSource) {
  const screen = source === 'screen'

  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError') {
      return screen
        ? 'Screen sharing was cancelled or blocked.'
        : 'Camera access was blocked. Allow it in your browser and try again.'
    }
    if (error.name === 'NotFoundError') return 'No camera was found.'
    if (error.name === 'NotReadableError') return 'Your camera is being used by another app.'
  }

  return screen ? 'Could not start screen sharing.' : 'Could not start your camera.'
}

function removePeer(userId: string) {
  const peer = peers.get(userId)
  if (!peer) return

  peer.connection.onnegotiationneeded = null
  peer.connection.close()
  peer.audio.pause()
  peer.audio.srcObject = null
  peers.delete(userId)
  stopWatchingSpeaker(userId)
  store().setRemoteVideo(userId, null)
}

function releaseVideoTrack() {
  if (!videoTrack) return

  // Detach first: stopping a track by hand must not look like the browser ending it.
  videoTrack.onended = null
  videoTrack.stop()
  videoTrack = null
}

function teardown() {
  attempt++

  for (const userId of [...peers.keys()]) removePeer(userId)
  stopWatchingAll()
  stopStream(localStream)
  localStream = null
  releaseVideoTrack()
  currentChannelId = null
  store().endSession()
}

function fail(message: string) {
  teardown()
  store().setError(message)
}

// The browser fires negotiationneeded whenever tracks are added or removed.
// Right now that only happens when we first connect to someone, because the
// video slot is created up front and later toggles don't need a new offer.
async function negotiate(userId: string, peer: Peer) {
  const { connection } = peer

  try {
    peer.makingOffer = true
    await connection.setLocalDescription()
    sendSignal(userId, { type: 'offer', sdp: connection.localDescription?.sdp ?? '' })
  } catch (error) {
    console.error('Failed to create voice offer:', error)
    if (peers.get(userId) === peer) removePeer(userId)
  } finally {
    peer.makingOffer = false
  }
}

function createPeer(userId: string): Peer {
  const connection = new RTCPeerConnection(RTC_CONFIG)
  const audio = new Audio()
  audio.autoplay = true

  const me = useAuthStore.getState().user?._id ?? ''

  const peer: Peer = {
    connection,
    audio,
    pendingCandidates: [],
    // Both sides compare the same two ids, so exactly one of them is polite.
    polite: me < userId,
    makingOffer: false,
    ignoreOffer: false,
    hasLocalTracks: false,
    video: null,
  }

  connection.onicecandidate = ({ candidate }) => {
    if (candidate) sendSignal(userId, { type: 'candidate', candidate: candidate.toJSON() })
  }

  connection.ontrack = ({ track, streams }) => {
    if (track.kind === 'video') {
      // The video slot has no stream attached, so wrap the track ourselves.
      store().setRemoteVideo(userId, streams[0] ?? new MediaStream([track]))
      return
    }

    audio.srcObject = streams[0]
    audio.play().catch(() => {})
    watchSpeaking(userId, streams[0])
  }

  connection.onnegotiationneeded = () => void negotiate(userId, peer)

  connection.onconnectionstatechange = () => {
    if (connection.connectionState === 'failed') removePeer(userId)
  }

  peers.set(userId, peer)
  return peer
}

// Puts the video (if we are sharing) into one peer's video slot.
function sendVideoTrack(peer: Peer, track: MediaStreamTrack | null) {
  peer.video?.sender.replaceTrack(track).catch((error) => {
    console.error('Failed to update video track:', error)
  })
}

// Safe to call more than once; the tracks are only attached the first time.
function addLocalTracks(peer: Peer) {
  const stream = localStream

  if (peer.hasLocalTracks || !stream) return

  peer.hasLocalTracks = true
  stream.getTracks().forEach((track) => peer.connection.addTrack(track, stream))

  // One video slot per peer, negotiated up front. When we are answering, the
  // offer already contains it, so we reuse it instead of adding a second one.
  const slot =
    peer.connection.getTransceivers().find((t) => t.receiver.track.kind === 'video') ??
    peer.connection.addTransceiver('video')

  slot.direction = 'sendrecv'
  peer.video = slot

  // Someone joining mid-share needs to see what we are already sending.
  if (videoTrack) sendVideoTrack(peer, videoTrack)
}

async function flushCandidates(peer: Peer) {
  const queued = peer.pendingCandidates.splice(0)

  for (const candidate of queued) {
    try {
      await peer.connection.addIceCandidate(candidate)
    } catch (error) {
      // Candidates that belong to an offer we ignored are expected to fail.
      if (!peer.ignoreOffer) throw error
    }
  }
}

// We only start the conversation with people who were already in the channel
// when we joined. Adding our tracks makes the browser fire negotiationneeded,
// which sends the offer.
function connectToPeer(userId: string) {
  addLocalTracks(createPeer(userId))
}

async function handleSignal({ channelId, from, data }: SignalEvent) {
  if (channelId !== currentChannelId) return

  try {
    if (data.type === 'candidate') {
      const existing = peers.get(from)
      if (!existing) return

      if (!existing.connection.remoteDescription) {
        existing.pendingCandidates.push(data.candidate)
        return
      }

      try {
        await existing.connection.addIceCandidate(data.candidate)
      } catch (error) {
        if (!existing.ignoreOffer) throw error
      }
      return
    }

    // Offers may create a peer; an answer only makes sense for someone we offered to.
    // The peer is created before any await so early candidates have somewhere to wait.
    const peer = peers.get(from) ?? (data.type === 'offer' ? createPeer(from) : null)
    if (!peer) return

    const { connection } = peer
    const collision =
      data.type === 'offer' && (peer.makingOffer || connection.signalingState !== 'stable')

    // On a collision the impolite side keeps its own offer and drops the incoming one.
    peer.ignoreOffer = collision && !peer.polite
    if (peer.ignoreOffer) return

    // For the polite side this also rolls back its own pending offer.
    await connection.setRemoteDescription({ type: data.type, sdp: data.sdp })
    await flushCandidates(peer)

    if (data.type === 'offer') {
      // Added after the offer is applied so the browser reuses its m-lines
      // instead of asking for a second negotiation.
      addLocalTracks(peer)
      await connection.setLocalDescription()
      sendSignal(from, { type: 'answer', sdp: connection.localDescription?.sdp ?? '' })
    }
  } catch (error) {
    console.error('Failed to handle voice signal:', error)
    removePeer(from)
  }
}

function handlePeerLeft({ channelId, userId }: { channelId: string; userId: string }) {
  if (channelId === currentChannelId) removePeer(userId)
}

// Reaches everyone in the call, even if they have left the community page and
// no longer get the community-wide participant updates.
function handleMediaState({ channelId, userId, video }: MediaStateEvent) {
  if (channelId !== currentChannelId) return

  store().setParticipantVideo(channelId, userId, video)
}

function handleClosed({ channelId }: { channelId: string }) {
  if (channelId !== store().activeChannelId) return

  fail(isDmCallKey(channelId) ? 'This call has ended.' : 'This voice channel was deleted.')
}

function handleRemoved({ channelId, reason }: { channelId: string; reason?: string }) {
  if (channelId !== store().activeChannelId) return

  fail(
    reason === 'replaced'
      ? 'You joined this call from another tab or device.'
      : isDmCallKey(channelId)
        ? 'You are no longer able to join this call.'
        : 'You no longer have access to this voice channel.',
  )
}

// The server drops us from voice when the socket disconnects, so the call is over.
function handleDisconnect() {
  if (store().status === 'idle') return

  fail(
    isDmCallKey(store().activeChannelId)
      ? 'Connection lost. Rejoin the call.'
      : 'Connection lost. Join the channel again.',
  )
}

async function joinTarget({ communityId, channelId, channelName, payload, withVideo }: JoinTarget) {
  if (store().activeChannelId === channelId) return

  // Switching channels: leave the current one first.
  if (store().status !== 'idle') leave()

  const thisAttempt = ++attempt
  store().startConnecting(communityId, channelId, channelName)

  if (!socket.connected) {
    fail('You are offline. Reconnect and try again.')
    return
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    fail('Voice needs HTTPS or localhost and a browser with microphone support.')
    return
  }

  let stream: MediaStream

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
  } catch (error) {
    if (thisAttempt === attempt) fail(describeMicError(error))
    return
  }

  if (thisAttempt !== attempt) {
    stopStream(stream)
    return
  }

  let response: JoinResponse

  try {
    response = await emitWithAck<JoinResponse>('voice:join', payload)
  } catch {
    stopStream(stream)
    if (thisAttempt === attempt) fail('Could not reach the server. Try again.')
    return
  }

  if (thisAttempt !== attempt) {
    // The user left while we were waiting, but the server may have accepted us.
    stopStream(stream)
    if (response.ok) socket.emit('voice:leave', { channelId })
    return
  }

  if (!response.ok) {
    stopStream(stream)
    fail(response.error ?? (isDmCallKey(channelId) ? 'Could not join the call.' : 'Could not join the voice channel.'))
    return
  }

  localStream = stream
  currentChannelId = channelId
  store().setConnected()
  const me = useAuthStore.getState().user?._id
  if (me) watchSpeaking(me, stream)
  for (const peer of response.peers ?? []) {
    connectToPeer(peer.userId)
  }

  // A video call starts with the camera on. If it fails, the call stays voice-only.
  if (withVideo) void startVideo('camera')
}

function join({ communityId, channelId, channelName }: JoinOptions) {
  return joinTarget({ communityId, channelId, channelName, payload: { communityId, channelId } })
}

function joinDm(conversationId: string, peerName: string, video: boolean) {
  return joinTarget({
    communityId: null,
    channelId: dmCallKey(conversationId),
    channelName: peerName,
    payload: { conversationId },
    withVideo: video,
  })
}

function leave() {
  const { activeChannelId } = store()

  if (activeChannelId && socket.connected) {
    socket.emit('voice:leave', { channelId: activeChannelId })
  }

  teardown()
}

function toggleMute() {
  if (!localStream) return

  const muted = !store().muted
  localStream.getAudioTracks().forEach((track) => {
    track.enabled = !muted
  })
  store().setMuted(muted)
}

function captureVideo(source: VoiceVideoSource) {
  if (source === 'screen') {
    return navigator.mediaDevices.getDisplayMedia({ video: SCREEN_CONSTRAINTS, audio: false })
  }

  return navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS })
}

async function announceVideo(channelId: string, video: VoiceVideoSource | null) {
  try {
    const response = await emitWithAck<{ ok: boolean }>('voice:media-state', {
      channelId,
      video,
    })
    return response.ok
  } catch {
    return false
  }
}

// Makes this track the one every peer receives, replacing the previous one.
function publishVideoTrack(track: MediaStreamTrack, source: VoiceVideoSource) {
  releaseVideoTrack()
  videoTrack = track

  // The browser's "Stop sharing" button (or unplugging the camera) ends the track.
  track.onended = () => {
    if (videoTrack === track) stopVideo()
  }

  for (const peer of peers.values()) sendVideoTrack(peer, track)
  store().setLocalVideo(source, new MediaStream([track]))
}

function stopVideo() {
  if (!videoTrack) return

  releaseVideoTrack()
  for (const peer of peers.values()) sendVideoTrack(peer, null)
  store().setLocalVideo(null, null)

  if (currentChannelId && socket.connected) {
    socket.emit('voice:media-state', { channelId: currentChannelId, video: null })
  }
}

async function startVideo(source: VoiceVideoSource) {
  const channelId = currentChannelId

  if (startingVideo || store().status !== 'connected' || !channelId) return

  startingVideo = true
  const thisAttempt = attempt

  try {
    const stream = await captureVideo(source)
    const [track] = stream.getVideoTracks()

    // The call ended while the browser prompt was open.
    if (thisAttempt !== attempt || !track) {
      stopStream(stream)
      return
    }

    publishVideoTrack(track, source)

    const announced = await announceVideo(channelId, source)

    if (!announced && thisAttempt === attempt) {
      stopVideo()
      store().setError('Could not share your video. Try again.')
    }
  } catch (error) {
    if (thisAttempt === attempt) store().setError(describeVideoError(error, source))
  } finally {
    startingVideo = false
  }
}

// Clicking the active source turns it off; clicking the other one switches to it.
function toggleVideo(source: VoiceVideoSource) {
  if (store().video === source) stopVideo()
  else void startVideo(source)
}

function toggleCamera() {
  toggleVideo('camera')
}

function toggleScreenShare() {
  toggleVideo('screen')
}

// Called once from useVoiceRealtime. Returns the cleanup function.
export function bindVoiceSocket() {
  socket.on('voice:signal', handleSignal)
  socket.on('voice:peer-left', handlePeerLeft)
  socket.on('voice:media-state', handleMediaState)
  socket.on('voice:closed', handleClosed)
  socket.on('voice:removed', handleRemoved)
  socket.on('disconnect', handleDisconnect)

  return () => {
    socket.off('voice:signal', handleSignal)
    socket.off('voice:peer-left', handlePeerLeft)
    socket.off('voice:media-state', handleMediaState)
    socket.off('voice:closed', handleClosed)
    socket.off('voice:removed', handleRemoved)
    socket.off('disconnect', handleDisconnect)
  }
}

export const voiceClient = { join, joinDm, leave, toggleMute, toggleCamera, toggleScreenShare }