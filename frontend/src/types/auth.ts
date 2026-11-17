export interface User {
  _id: string
  username: string
  displayName: string
  email: string
  avatar: string
  bio: string
  readReceipts?: boolean
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  user: User
  token: string
}

export interface RegisterPayload {
  username: string
  displayName: string
  email: string
  password: string
}

export interface LoginPayload {
  email: string
  password: string
}