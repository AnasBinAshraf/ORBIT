import { useEffect } from 'react'
import { bindCallSocket } from '../services/call.service'
import { socket } from '../services/socket'
import { bindVoiceSocket } from '../services/voice.service'
import { useVoiceStore } from '../store/voice.store'
import type { VoiceChannelSnapshot, VoiceParticipant } from '../types/voice'

// Despite the name, this binds both the community voice and the DM call listeners.
export function useVoiceRealtime() {
  useEffect(() => {
    // Sent when we join a community room: who is already in voice there.
    function handleSync({ channels }: { channels: VoiceChannelSnapshot[] }) {
      useVoiceStore.getState().syncParticipants(channels)
    }

    function handleParticipants({
      channelId,
      participants,
    }: {
      channelId: string
      participants: VoiceParticipant[]
    }) {
      useVoiceStore.getState().setParticipants(channelId, participants)
    }

    socket.on('voice:sync', handleSync)
    socket.on('voice:participants', handleParticipants)
    const unbindVoice = bindVoiceSocket()
    const unbindCall = bindCallSocket()

    return () => {
      socket.off('voice:sync', handleSync)
      socket.off('voice:participants', handleParticipants)
      unbindVoice()
      unbindCall()
    }
  }, [])
}