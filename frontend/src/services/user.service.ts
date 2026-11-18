import { api } from './api'
import type { User } from '../types/auth'
import type { PublicProfile } from '../types/user'

export interface ProfileChanges {
  displayName?: string
  bio?: string
  readReceipts?: boolean
}

export interface PasswordChange {
  currentPassword: string
  newPassword: string
}

export async function getProfile(userId: string): Promise<PublicProfile> {
  const { data } = await api.get<{ user: PublicProfile }>(`/users/${userId}`)
  return data.user
}

export async function updateProfile(changes: ProfileChanges): Promise<User> {
  const { data } = await api.patch<{ user: User }>('/users/me', changes)
  return data.user
}

export async function uploadAvatar(file: File): Promise<User> {
  const form = new FormData()
  form.append('file', file)

  const { data } = await api.put<{ user: User }>('/users/me/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.user
}

export async function removeAvatar(): Promise<User> {
  const { data } = await api.delete<{ user: User }>('/users/me/avatar')
  return data.user
}

export async function changePassword(payload: PasswordChange): Promise<void> {
  await api.put('/users/me/password', payload)
}