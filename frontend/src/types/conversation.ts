export type ConversationStatus = 'active' | 'pending'

export interface ConversationUser {
  userId: string
  username: string
  displayName: string
  avatar?: string | null
}
export interface ConversationReceipt {
  messageId: string
  at: string
}
export interface Conversation {
  _id: string
  lastMessageAt: string | null
  unreadCount: number
  status: ConversationStatus
  requestedByMe: boolean
  blockedByMe: boolean
  user: ConversationUser | null
  otherReceipt?: ConversationReceipt | null
}