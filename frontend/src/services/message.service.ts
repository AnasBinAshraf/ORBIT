import { api } from './api'
import type { BulkDeleteResult, Message, MessagePage, MessageScope } from '../types/message'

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

export async function sendMessage(
  basePath: string,
  content: string,
  replyTo?: string,
): Promise<Message> {
  const { data } = await api.post<{ message: Message }>(basePath, { content, replyTo })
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

export async function deleteMessage(basePath: string, messageId: string): Promise<Message | null> {
  const { data } = await api.delete<{ message?: Message }>(`${basePath}/${messageId}`)
  return data?.message ?? null
}

interface UploadOptions {
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export async function sendAttachment(
  basePath: string,
  file: File,
  content: string,
  replyTo?: string,
  options: UploadOptions = {},
): Promise<Message> {
  const form = new FormData()
  form.append('file', file)
  if (content) form.append('content', content)
  if (replyTo) form.append('replyTo', replyTo)

  const { data } = await api.post<{ message: Message }>(`${basePath}/upload`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal: options.signal,
    onUploadProgress: (event) => {
      const total = event.total ?? file.size

      if (total > 0) {
        options.onProgress?.(Math.min(100, Math.round((event.loaded / total) * 100)))
      }
    },
  })
  return data.message
}
export async function sendVoiceNote(
  basePath: string,
  file: File,
  duration: number,
  waveform: number[] | undefined,
  replyTo?: string,
  options: UploadOptions = {},
): Promise<Message> {
  const form = new FormData()
  form.append('file', file)
  form.append('duration', String(duration))
  if (waveform) form.append('waveform', JSON.stringify(waveform))
  if (replyTo) form.append('replyTo', replyTo)

  const { data } = await api.post<{ message: Message }>(`${basePath}/voice`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    signal: options.signal,
    onUploadProgress: (event) => {
      const total = event.total ?? file.size

      if (total > 0) {
        options.onProgress?.(Math.min(100, Math.round((event.loaded / total) * 100)))
      }
    },
  })
  return data.message
}
export async function toggleReaction(
  basePath: string,
  messageId: string,
  emoji: string,
): Promise<Message> {
  const { data } = await api.put<{ message: Message }>(`${basePath}/${messageId}/reactions`, {
    emoji,
  })
  return data.message
}

export async function getMessagesAround(basePath: string, messageId: string): Promise<MessagePage> {
  const { data } = await api.get<MessagePage>(basePath, { params: { around: messageId } })
  return data
}

export async function getMessagesAfter(basePath: string, messageId: string): Promise<MessagePage> {
  const { data } = await api.get<MessagePage>(basePath, { params: { after: messageId } })
  return data
}

export async function bulkDeleteMessages(
  basePath: string,
  messageIds: string[],
): Promise<BulkDeleteResult> {
  const { data } = await api.post<BulkDeleteResult>(`${basePath}/bulk-delete`, { messageIds })
  return data
}

export async function hideMessages(basePath: string, messageIds: string[]): Promise<number> {
  const { data } = await api.post<{ hidden: number }>(`${basePath}/hide`, { messageIds })
  return data.hidden
}