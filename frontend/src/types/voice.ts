export type VoiceVideoSource = 'camera' | 'screen'

export interface VoiceParticipant {
  userId: string
  username: string
  displayName: string
  avatar?: string | null
  // What this person is sharing right now. Null or missing means no video.
  video?: VoiceVideoSource | null
}

export interface VoiceChannelSnapshot {
  channelId: string
  participants: VoiceParticipant[]
}

export type VoiceStatus = 'idle' | 'connecting' | 'connected'