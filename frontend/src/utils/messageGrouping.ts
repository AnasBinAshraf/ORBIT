import type { Message } from '../types/message'

const GROUP_WINDOW_MS = 5 * 60 * 1000

function isPlainText(message: Message) {
  return !message.deleted && (!message.kind || message.kind === 'text')
}

export function isGrouped(previous: Message | undefined, current: Message) {
  if (!previous || !previous.author || !current.author) return false
  if (!isPlainText(previous) || !isPlainText(current)) return false
  if (current.replyTo) return false
  if (previous.author._id !== current.author._id) return false

  const before = new Date(previous.createdAt)
  const after = new Date(current.createdAt)
  const gap = after.getTime() - before.getTime()

  return gap <= GROUP_WINDOW_MS && before.toDateString() === after.toDateString()
}