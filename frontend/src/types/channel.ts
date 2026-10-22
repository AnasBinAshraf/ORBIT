export type ChannelType = 'text' | 'voice'
export type ChannelMinRole = 'member' | 'moderator' | 'admin'

export interface Channel {
  _id: string
  community: string
  name: string
  description: string
  type: ChannelType
  minRole: ChannelMinRole
  team?: string | null
  createdBy: string
  unreadCount?: number
  createdAt: string
  updatedAt: string
}

export interface CreateChannelPayload {
  name: string
  description?: string
  type?: ChannelType
  minRole?: ChannelMinRole
}