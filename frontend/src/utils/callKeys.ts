const DM_PREFIX = 'dm:'

// Voice sessions are keyed by channel id, or by dm:<conversationId> for DM calls.
export function dmCallKey(conversationId: string) {
  return `${DM_PREFIX}${conversationId}`
}

export function isDmCallKey(key: string | null) {
  return key !== null && key.startsWith(DM_PREFIX)
}

export function conversationIdOfKey(key: string) {
  return key.slice(DM_PREFIX.length)
}