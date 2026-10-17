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

function createPeer(userId: string): Peer {
  const connection = new RTCPeerConnection(RTC_CONFIG)
  const audio = new Audio()
  audio.autoplay = true

  localStream?.getTracks().forEach((track) => connection.addTrack(track, localStream!))

  connection.onicecandidate = ({ candidate }) => {
    if (candidate) sendSignal(userId, { type: 'candidate', candidate: candidate.toJSON() })
  }

    connection.ontrack = ({ streams }) => {
    audio.srcObject = streams[0]
    audio.play().catch(() => {})
    watchSpeaking(userId, streams[0])
  }

  connection.onconnectionstatechange = () => {
    if (connection.connectionState === 'failed') removePeer(userId)
  }

  const peer: Peer = { connection, audio, pendingCandidates: [] }
  peers.set(userId, peer)
  return peer
}

async function flushCandidates(peer: Peer) {
  const queued = peer.pendingCandidates.splice(0)

  for (const candidate of queued) {
    await peer.connection.addIceCandidate(candidate)
  }
}

// We only send offers to people who were already in the channel when we joined.
// They only answer, which avoids both sides offering at once.
async function connectToPeer(userId: string) {
  const peer = createPeer(userId)

  try {
    const offer = await peer.connection.createOffer()
    await peer.connection.setLocalDescription(offer)
    sendSignal(userId, { type: 'offer', sdp: offer.sdp ?? '' })
  } catch (error) {
    console.error('Failed to create voice offer:', error)
    removePeer(userId)
  }
}

async function handleSignal({ channelId, from, data }: SignalEvent) {
  if (channelId !== currentChannelId) return

  try {
    if (data.type === 'offer') {
      // Create the peer before any await so early candidates have somewhere to wait.
      const peer = peers.get(from) ?? createPeer(from)

      await peer.connection.setRemoteDescription({ type: 'offer', sdp: data.sdp })
      await flushCandidates(peer)

      const answer = await peer.connection.createAnswer()
      await peer.connection.setLocalDescription(answer)
      sendSignal(from, { type: 'answer', sdp: answer.sdp ?? '' })
      return
    }

    const peer = peers.get(from)
    if (!peer) return

    if (data.type === 'answer') {
      await peer.connection.setRemoteDescription({ type: 'answer', sdp: data.sdp })
      await flushCandidates(peer)
      return
    }

    if (peer.connection.remoteDescription) {
      await peer.connection.addIceCandidate(data.candidate)
    } else {
      peer.pendingCandidates.push(data.candidate)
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