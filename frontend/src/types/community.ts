export type CommunityRole = 'owner' | 'admin' | 'moderator' | 'member'

export interface Community {
  _id: string
  name: string
  description: string
  icon: string
  owner: string
  role: CommunityRole
  unreadCount?: number
  createdAt: string
  updatedAt: string
}

export interface CreateCommunityPayload {
  name: string
  description?: string
}

export interface CommunityMember {
  userId: string
  username: string
  displayName: string
  avatar: string
  role: CommunityRole
  joinedAt: string
}

export interface BannedUser {
  userId: string
  username: string
  displayName: string
  avatar: string
  reason: string
  bannedAt: string
  bannedBy: { userId: string; username: string } | null
}