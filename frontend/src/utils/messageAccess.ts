import type { Message } from '../types/message'

interface DeleteContext {
  currentUserId: string | undefined
  isStaff: boolean
  canManagePolls: boolean
}

export function canDeleteMessage(message: Message, context: DeleteContext) {
  if (message.deleted) return false

  const isAuthor = message.author !== null && message.author._id === context.currentUserId
  const isCard = message.kind !== undefined && message.kind !== 'text'

  return isAuthor || context.isStaff || (isCard && context.canManagePolls)
}