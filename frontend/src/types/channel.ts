export type ChannelType = 'text' | 'voice'

export interface Channel {
  _id: string
  community: string
  name: string
  description: string
  type: ChannelType
  createdBy: string
  unreadCount?: number
  createdAt: string
  updatedAt: string
}

export interface CreateChannelPayload {
  name: string
  description?: string
  type?: ChannelType
}