import { socket } from './socket'
import { emitWithAck } from './socketAck'
import { voiceClient } from './voice.service'
import { useCallStore } from '../store/call.store'
import { useVoiceStore } from '../store/voice.store'
import type { CallEndReason, IncomingCall } from '../types/call'
import type { VoiceParticipant } from '../types/voice'
import { dmCallKey } from '../utils/callKeys'

interface CallResponse {
  ok: boolean
  error?: string
  busy?: boolean
  // The call is already running (the other person left it), so we rejoin it.
  active?: boolean
  video?: boolean
}

const END_NOTICES: Partial<Record<CallEndReason, string>> = {
  declined: 'They declined the call.',
  missed: 'No answer.',
  // Also used when a block ends the call, so the wording stays neutral.
  cancelled: 'The call ended.',
}

// Stops a double click on Accept from answering twice.
let answering = false

function store() {
  return useCallStore.getState()
}

async function invite(conversationId: string, video: boolean, peerName: string) {
  if (store().outgoing || store().incoming) return

  store().setNotice('')

  if (!socket.connected) {
    store().setNotice('You are offline. Reconnect and try again.')
    return
  }

  store().setOutgoing({ conversationId, video, peerName })

  try {
    const response = await emitWithAck<CallResponse>('call:invite', { conversationId, video })

    if (response.ok) return

    // Our ring may already have ended while we waited for the answer.
    if (store().outgoing?.conversationId === conversationId) store().setOutgoing(null)

    if (response.active) {
      await voiceClient.joinDm(conversationId, peerName, video)
      return
    }

    store().setNotice(response.error ?? 'Could not start the call.')
  } catch {
    store().setOutgoing(null)
    store().setNotice('Could not reach the server. Try again.')
  }
}

function cancel() {
  const { outgoing } = store()

  if (!outgoing) return

  store().setOutgoing(null)
  socket.emit('call:cancel', { conversationId: outgoing.conversationId })
}

async function accept() {
  const { incoming } = store()

  if (!incoming || answering) return

  answering = true

  try {
    const response = await emitWithAck<CallResponse>('call:accept', {
      conversationId: incoming.conversationId,
    })

    store().setIncoming(null)

    if (!response.ok) {
      store().setNotice(response.error ?? 'This call is no longer available.')
      return
    }

    await voiceClient.joinDm(
      incoming.conversationId,
      incoming.caller.displayName,
      Boolean(response.video),
    )
  } catch {
    store().setIncoming(null)
    store().setNotice('Could not reach the server. Try again.')
  } finally {
    answering = false
  }
}

function decline() {
  const { incoming } = store()

  if (!incoming) return

  store().setIncoming(null)
  socket.emit('call:decline', { conversationId: incoming.conversationId })
}

// For the "Rejoin call" button after leaving a call that is still running.
function rejoin(conversationId: string, peerName: string) {
  return voiceClient.joinDm(conversationId, peerName, false)
}

function handleIncoming(call: IncomingCall) {
  store().setNotice('')
  store().setIncoming(call)
}

// Every device of the caller hears this; only the one that placed the call joins.
function handleAccepted({ conversationId }: { conversationId: string; video: boolean }) {
  const { outgoing } = store()

  if (outgoing?.conversationId !== conversationId) return

  store().setOutgoing(null)
  void voiceClient.joinDm(conversationId, outgoing.peerName, outgoing.video)
}

function handleEnded({
  conversationId,
  reason,
}: {
  conversationId: string
  reason: CallEndReason
}) {
  const { incoming, outgoing } = store()

  if (outgoing?.conversationId === conversationId) {
    store().setOutgoing(null)
    store().setNotice(END_NOTICES[reason] ?? '')
  }

  if (incoming?.conversationId === conversationId) {
    store().setIncoming(null)

    if (reason === 'missed') {
      store().setNotice(`Missed call from ${incoming.caller.displayName}.`)
    }
  }
}

function handleState({
  conversationId,
  participants,
}: {
  conversationId: string
  participants: VoiceParticipant[]
}) {
  store().setActive(conversationId, participants)

  // The call window reads people from the voice store, so keep it in step.
  useVoiceStore.getState().setParticipants(dmCallKey(conversationId), participants)
}

// Asks the server which DM calls we belong to. Runs on first load, after a
// reload, and after every reconnect.
function requestSync() {
  socket.emit('call:sync')
}

// A dropped socket loses any ring, since the server only rings live sockets.
// What we knew about running calls may be stale too, so we forget it and let
// the next sync fill it in again.
function handleDisconnect() {
  store().setIncoming(null)
  store().setOutgoing(null)

  for (const conversationId of Object.keys(store().active)) {
    handleState({ conversationId, participants: [] })
  }
}

// Called once from useVoiceRealtime. Returns the cleanup function.
export function bindCallSocket() {
  socket.on('call:incoming', handleIncoming)
  socket.on('call:accepted', handleAccepted)
  socket.on('call:ended', handleEnded)
  socket.on('call:state', handleState)
  socket.on('connect', requestSync)
  socket.on('disconnect', handleDisconnect)

  // The socket may already be connected by the time this runs.
  if (socket.connected) requestSync()

  return () => {
    socket.off('call:incoming', handleIncoming)
    socket.off('call:accepted', handleAccepted)
    socket.off('call:ended', handleEnded)
    socket.off('call:state', handleState)
    socket.off('connect', requestSync)
    socket.off('disconnect', handleDisconnect)
  }
}

export const callClient = { invite, cancel, accept, decline, rejoin }