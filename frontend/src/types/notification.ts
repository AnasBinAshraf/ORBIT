export interface NotificationActor {
  _id: string
  username: string
  displayName: string
  avatar?: string | null
}

export interface AppNotification {
  _id: string
  recipient: string
  type: 'mention'
  message: string
  actor: NotificationActor | null
  channel: { _id: string; name: string } | null
  community: { _id: string; name: string } | null
  readAt: string | null
  createdAt: string
}

export interface NotificationPage {
  notifications: AppNotification[]
  hasMore: boolean
}export interface NotificationActor {
  _id: string
  username: string
  displayName: string
  avatar?: string | null
}

export interface AppNotification {
  _id: string
  recipient: string
  type: 'mention'
  message: string
  actor: NotificationActor | null
  channel: { _id: string; name: string } | null
  community: { _id: string; name: string } | null
  readAt: string | null
  createdAt: string
}

export interface NotificationPage {
  notifications: AppNotification[]
  hasMore: boolean
}