export interface PublicProfile {
  _id: string
  username: string
  displayName: string
  avatar: string
  bio: string
  createdAt: string
}
export interface ProfileUpdate {
  userId: string
  displayName: string
  avatar: string
  bio: string
}
