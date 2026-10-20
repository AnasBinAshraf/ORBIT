import { api } from './api'
import type { Conversation } from '../types/conversation'

export async function getConversations(): Promise<Conversation[]> {
  const { data } = await api.get<{ conversations: Conversation[] }>('/conversations')
  return data.conversations
}

export async function startConversation(userId: string): Promise<Conversation> {
  const { data } = await api.post<{ conversation: Conversation }>('/conversations', { userId })
  return data.conversation
}

export async function markConversationRead(conversationId: string): Promise<void> {
  await api.post(`/conversations/${conversationId}/read`)
}

export async function acceptConversation(conversationId: string): Promise<Conversation> {
  const { data } = await api.post<{ conversation: Conversation }>(
    `/conversations/${conversationId}/accept`,
  )
  return data.conversation
}

export async function declineConversation(conversationId: string): Promise<void> {
  await api.post(`/conversations/${conversationId}/decline`)
}