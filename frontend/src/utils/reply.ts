import type { Message } from '../types/message'

const SNIPPET_LENGTH = 100

export function getReplySnippet(message: Message) {
  if (message.content) return message.content.slice(0, SNIPPET_LENGTH)

return message.attachments[0]?.kind === 'image'
    ? 'Photo'
    : message.attachments[0]?.kind === 'audio'
      ? 'Voice message'
      : 'File'
}