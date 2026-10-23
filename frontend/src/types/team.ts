export type TeamRole = 'leader' | 'moderator' | 'member'
export type EditableTeamRole = 'moderator' | 'member'

export interface Team {
  _id: string
  community: string
  name: string
  description: string
  memberCount: number
  myRole: TeamRole | null
  createdAt: string
}

export interface TeamMember {
  userId: string
  username: string
  displayName: string
  avatar: string
  role: TeamRole
  joinedAt: string
}

export interface TeamInput {
  name: string
  description?: string
}