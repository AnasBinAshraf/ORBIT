import { api } from './api'
import type { CreatePollPayload, Message, Poll } from '../types/message'

function pollsPath(basePath: string) {
  return basePath.replace(/\/messages$/, '/polls')
}

export async function createPoll(basePath: string, payload: CreatePollPayload): Promise<Message> {
  const { data } = await api.post<{ message: Message }>(pollsPath(basePath), payload)
  return data.message
}

export async function votePoll(
  basePath: string,
  messageId: string,
  options: string[],
): Promise<Poll> {
  const { data } = await api.put<{ poll: Poll }>(`${pollsPath(basePath)}/${messageId}/vote`, {
    options,
  })
  return data.poll
}

export async function closePoll(basePath: string, messageId: string): Promise<Poll> {
  const { data } = await api.post<{ poll: Poll }>(`${pollsPath(basePath)}/${messageId}/close`)
  return data.poll
}