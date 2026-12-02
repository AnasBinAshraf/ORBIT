export type CommunityRole = 'owner' | 'admin' | 'moderator' | 'member'

export interface Community {
  _id: string
  name: string
  description: string
  icon: string
  owner: string
  joinMode: JoinMode
  visibility?: CommunityVisibility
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


export type JoinMode = 'open' | 'approval'
export type CommunityVisibility = 'public' | 'private'
export type JoinStatus = 'none' | 'pending' | 'member'

export interface CommunityPreview {
  _id: string
  name: string
  description: string
  icon: string
  joinMode: JoinMode
  memberCount: number
}

export interface CommunityPreviewResult {
  community: CommunityPreview
  status: JoinStatus
}

export type JoinResult =
  | { status: 'joined'; community: Community }
  | { status: 'pending'; community: CommunityPreview }

export interface JoinRequestUser {
  userId: string
  username: string
  displayName: string
  avatar: string
  requestedAt: string
}


export interface CommunityDetails {
  _id: string
  name: string
  description: string
  icon: string
}

export interface CommunityProfileInfo {
  memberCount: number
  owner: {
    userId: string
    username: string
    displayName: string
    avatar: string
  } | null
}
export interface CommunitySearchResult {
  _id: string
  name: string
  description: string
  icon: string
  joinMode: JoinMode
  memberCount: number
  status: JoinStatus
}

export interface CommunitySearchPage {
  communities: CommunitySearchResult[]
  nextOffset: number | null
}