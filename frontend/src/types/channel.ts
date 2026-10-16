export interface Channel {
  _id: string
  community: string
  name: string
  description: string
  type: 'text'
  createdBy: string
  unreadCount?: number
  createdAt: string
  updatedAt: string
}

export interface CreateChannelPayload {
  name: string
  description?: string
}