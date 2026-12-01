export type ChannelType = 'text' | 'voice'
export type ChannelMinRole = 'member' | 'moderator' | 'admin'

export interface Channel {
  _id: string
  community: string
  name: string
  description: string
  type: ChannelType
  minRole: ChannelMinRole
  announcementOnly?: boolean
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
  announcementOnly?: boolean
}

export interface SeenUser {
  userId: string
  username: string
  displayName: string
  avatar: string
}

export interface SeenList {
  enabled: boolean
  count: number
  users: SeenUser[]
}