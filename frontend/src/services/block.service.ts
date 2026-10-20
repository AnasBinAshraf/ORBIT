import { api } from './api'
import type { BlockedUser } from '../types/block'

export async function getBlockedUsers(): Promise<BlockedUser[]> {
  const { data } = await api.get<{ users: BlockedUser[] }>('/users/blocked')
  return data.users
}

export async function blockUser(userId: string): Promise<void> {
  await api.post(`/users/${userId}/block`)
}

export async function unblockUser(userId: string): Promise<void> {
  await api.delete(`/users/${userId}/block`)
}