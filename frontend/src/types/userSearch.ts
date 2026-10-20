export interface UserSearchResult {
  userId: string
  username: string
  displayName: string
  avatar?: string | null
  blockedByMe: boolean
}