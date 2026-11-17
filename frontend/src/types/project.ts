export type ProjectStatus = 'active' | 'archived'
export type TaskStatus = 'todo' | 'in_progress' | 'done'

export interface ProjectScope {
  communityId: string
  teamId?: string
}

export interface Assignable {
  userId: string
  username: string
  displayName: string
}

export interface Project {
  _id: string
  community: string
  team: string | null
  name: string
  description: string
  status: ProjectStatus
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface TaskAssignee {
  userId: string
  username: string
  displayName: string
  avatar: string
  isMember: boolean
}

export interface Task {
  _id: string
  project: string
  community: string
  team: string | null
  title: string
  description: string
  status: TaskStatus
  dueDate: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
  assignee: TaskAssignee | null
}

export interface ProjectInput {
  name: string
  description?: string
}

export interface ProjectChanges {
  name?: string
  description?: string
  status?: ProjectStatus
}

export interface TaskInput {
  title: string
  description?: string
  assignee?: string | null
  dueDate?: string | null
}