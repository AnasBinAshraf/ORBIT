export type NotificationType =
  | 'mention'
  | 'everyone'
  | 'reply'
  | 'dm_request'
  | 'join_request'
  | 'join_approved'
  | 'join_rejected'
  | 'banned'
  | 'unbanned'
  | 'kicked'
  | 'role_changed'
  | 'ownership_transferred'
  | 'task_done'
  | 'poll_created'
  | 'poll_closed'
  | 'schedule_created'
  | 'schedule_fixed'

export interface NotificationActor {
  _id: string
  username: string
  displayName: string
  avatar?: string | null
}

export interface AppNotification {
  _id: string
  recipient: string
  type: NotificationType
  message: string | null
  conversation: string | null
  role: string | null
  reason: string | null
  subject: string | null
  project: string | null
  team: string | null
  actor: NotificationActor | null
  channel: { _id: string; name: string } | null
  community: { _id: string; name: string } | null
  readAt: string | null
  handledAt: string | null
  createdAt: string
}

export interface NotificationPage {
  notifications: AppNotification[]
  hasMore: boolean
}