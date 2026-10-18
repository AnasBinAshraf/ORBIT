export type ActivityType =
  | 'member_joined'
  | 'member_left'
  | 'role_changed'
  | 'ownership_transferred'
  | 'channel_created'
  | 'channel_deleted'
  | 'member_kicked'
  | 'member_banned'
  | 'member_unbanned'

export interface ActivityPerson {
  userId: string
  username: string
  displayName: string
}

export interface ActivityEntry {
  _id: string
  community: string
  type: ActivityType
  actor: ActivityPerson
  target: ActivityPerson | null
  meta: Record<string, string>
  createdAt: string
}

export interface ActivityPage {
  entries: ActivityEntry[]
  hasMore: boolean
}