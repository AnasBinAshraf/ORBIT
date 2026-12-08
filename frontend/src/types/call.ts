import type { VoiceParticipant } from './voice'

export type CallPerson = Pick<VoiceParticipant, 'userId' | 'username' | 'displayName' | 'avatar'>

export interface IncomingCall {
  conversationId: string
  video: boolean
  caller: CallPerson
}

export interface OutgoingCall {
  conversationId: string
  video: boolean
  peerName: string
}

export type CallEndReason = 'declined' | 'cancelled' | 'missed' | 'answered-elsewhere'
