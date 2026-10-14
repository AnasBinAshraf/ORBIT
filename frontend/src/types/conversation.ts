export interface ConversationUser {
  userId: string
  username: string
  displayName: string
  avatar?: string | null
}

export interface Conversation {
  _id: string
  lastMessageAt: string | null
  unreadCount: number
  user: ConversationUser | null
}