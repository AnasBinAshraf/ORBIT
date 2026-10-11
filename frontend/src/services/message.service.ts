import { api } from './api'
import type { Message, MessagePage } from '../types/message'

function messagesUrl(communityId: string, channelId: string) {
  return `/communities/${communityId}/channels/${channelId}/messages`
}

export async function getMessages(
  communityId: string,
  channelId: string,
  before?: string,
): Promise<MessagePage> {
  const { data } = await api.get<MessagePage>(messagesUrl(communityId, channelId), {
    params: { before },
  })
  return data
}

export async function sendMessage(
  communityId: string,
  channelId: string,
  content: string,
): Promise<Message> {
  const { data } = await api.post<{ message: Message }>(messagesUrl(communityId, channelId), {
    content,
  })
  return data.message
}

export async function editMessage(
  communityId: string,
  channelId: string,
  messageId: string,
  content: string,
): Promise<Message> {
  const { data } = await api.patch<{ message: Message }>(
    `${messagesUrl(communityId, channelId)}/${messageId}`,
    { content },
  )
  return data.message
}

export async function deleteMessage(
  communityId: string,
  channelId: string,
  messageId: string,
): Promise<void> {
  await api.delete(`${messagesUrl(communityId, channelId)}/${messageId}`)
}