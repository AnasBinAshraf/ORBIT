import { socket } from './socket'
import { useVoiceStore } from '../store/voice.store'
import type { VoiceParticipant } from '../types/voice'
import { useAuthStore } from '../store/auth.store'
import { stopWatchingAll, stopWatchingSpeaker, watchSpeaking } from './voiceActivity'

// STUN is enough on localhost and most home networks.
// Strict NATs need a TURN relay, which we add at deployment.
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

type SignalData =
  | { type: 'offer'; sdp: string }
  | { type: 'answer'; sdp: string }
  | { type: 'candidate'; candidate: RTCIceCandidateInit }

interface SignalEvent {
  channelId: string
  from: string
  data: SignalData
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
}

export interface JoinOptions {
  communityId: string
  channelId: string
  channelName: string
}

let localStream: MediaStream | null = null
let currentChannelId: string | null = null
const peers = new Map<string, Peer>()

// Bumped on every join/teardown so a slow join that was cancelled can tell.
let attempt = 0

function store() {
  return useVoiceStore.getState()
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

function emitWithAck<T>(event: string, payload: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit(event, payload, (error: Error | null, response: T) => {
      if (error) reject(error)
      else resolve(response)
    })
  })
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

function removePeer(userId: string) {
  const peer = peers.get(userId)
  if (!peer) return

  peer.connection.onnegotiationneeded = null
  peer.connection.close()
  peer.audio.pause()
  peer.audio.srcObject = null
  peers.delete(userId)
  stopWatchingSpeaker(userId)
}

function teardown() {
  attempt++

  for (const userId of [...peers.keys()]) removePeer(userId)
  stopWatchingAll()
  stopStream(localStream)
  localStream = null
  currentChannelId = null
  store().endSession()
}

function fail(message: string) {
  teardown()
  store().setError(message)
}

// The browser fires negotiationneeded whenever tracks are added or removed.
// Right now that only happens when we first connect to someone; camera and
// screen share will trigger it mid-call later.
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
  }

  connection.onicecandidate = ({ candidate }) => {
    if (candidate) sendSignal(userId, { type: 'candidate', candidate: candidate.toJSON() })
  }

  connection.ontrack = ({ streams }) => {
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

// Safe to call more than once; the tracks are only attached the first time.
function addLocalTracks(peer: Peer) {
  const stream = localStream

  if (peer.hasLocalTracks || !stream) return

  peer.hasLocalTracks = true
  stream.getTracks().forEach((track) => peer.connection.addTrack(track, stream))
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

function handleClosed({ channelId }: { channelId: string }) {
  if (channelId !== store().activeChannelId) return

  fail('This voice channel was deleted.')
}

// The server drops us from voice when the socket disconnects, so the call is over.
function handleDisconnect() {
  if (store().status === 'idle') return

  fail('Connection lost. Join the channel again.')
}

async function join({ communityId, channelId, channelName }: JoinOptions) {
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
    response = await emitWithAck<JoinResponse>('voice:join', { communityId, channelId })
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
    fail(response.error ?? 'Could not join the voice channel.')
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

// Called once from useVoiceRealtime. Returns the cleanup function.
export function bindVoiceSocket() {
  socket.on('voice:signal', handleSignal)
  socket.on('voice:peer-left', handlePeerLeft)
  socket.on('voice:closed', handleClosed)
  socket.on('disconnect', handleDisconnect)

  return () => {
    socket.off('voice:signal', handleSignal)
    socket.off('voice:peer-left', handlePeerLeft)
    socket.off('voice:closed', handleClosed)
    socket.off('disconnect', handleDisconnect)
  }
}

export const voiceClient = { join, leave, toggleMute }