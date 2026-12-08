import { create } from 'zustand'
import type { IncomingCall, OutgoingCall } from '../types/call'
import type { VoiceParticipant } from '../types/voice'

interface CallState {
  // Someone is ringing us. The server allows only one ring per person.
  incoming: IncomingCall | null
  // We are ringing someone.
  outgoing: OutgoingCall | null
  // conversationId -> people inside a running DM call (from call:state)
  active: Record<string, VoiceParticipant[]>
  // Short message about how the last call attempt ended.
  notice: string
  setIncoming: (call: IncomingCall | null) => void
  setOutgoing: (call: OutgoingCall | null) => void
  setActive: (conversationId: string, participants: VoiceParticipant[]) => void
  setNotice: (notice: string) => void
  reset: () => void
}

export const useCallStore = create<CallState>()((set) => ({
  incoming: null,
  outgoing: null,
  active: {},
  notice: '',

  setIncoming(incoming) {
    set({ incoming })
  },

  setOutgoing(outgoing) {
    set({ outgoing })
  },

  setActive(conversationId, participants) {
    set((state) => {
      const next = { ...state.active }

      if (participants.length === 0) delete next[conversationId]
      else next[conversationId] = participants

      return { active: next }
    })
  },

  setNotice(notice) {
    set({ notice })
  },

  reset() {
    set({ incoming: null, outgoing: null, active: {}, notice: '' })
  },
}))