import { api } from './api'
import type { Message, MessagePage, MessageScope } from '../types/message'

export function channelScope(communityId: string, channelId: string): MessageScope {
  return {
    id: channelId,
    basePath: `/communities/${communityId}/channels/${channelId}/messages`,
  }
}

export function conversationScope(conversationId: string): MessageScope {
  return {
    id: conversationId,
    basePath: `/conversations/${conversationId}/messages`,
  }
}

export async function getMessages(basePath: string, before?: string): Promise<MessagePage> {
  const { data } = await api.get<MessagePage>(basePath, { params: { before } })
  return data
}

export async function sendMessage(basePath: string, content: string): Promise<Message> {
  const { data } = await api.post<{ message: Message }>(basePath, { content })
  return data.message
}

export async function editMessage(
  basePath: string,
  messageId: string,
  content: string,
): Promise<Message> {
  const { data } = await api.patch<{ message: Message }>(`${basePath}/${messageId}`, { content })
  return data.message
}

export async function deleteMessage(basePath: string, messageId: string): Promise<void> {
  await api.delete(`${basePath}/${messageId}`)
}