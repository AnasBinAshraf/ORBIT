export interface BlockedUser {
  userId: string
  username: string
  displayName: string
  avatar?: string | null
  blockedAt: string
}