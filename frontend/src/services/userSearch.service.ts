import { api } from './api'
import type { UserSearchResult } from '../types/userSearch'

export async function searchUsers(q: string): Promise<UserSearchResult[]> {
  const { data } = await api.get<{ users: UserSearchResult[] }>('/users/search', {
    params: { q },
  })
  return data.users
}