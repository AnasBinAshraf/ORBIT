export interface VoiceParticipant {
  userId: string
  username: string
  displayName: string
  avatar?: string | null
}

export interface VoiceChannelSnapshot {
  channelId: string
  participants: VoiceParticipant[]
}

export type VoiceStatus = 'idle' | 'connecting' | 'connected'