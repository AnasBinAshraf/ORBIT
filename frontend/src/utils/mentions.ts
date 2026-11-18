// Must match MENTION_PATTERN in backend/src/services/message.service.js.
const MENTION_PATTERN = /(?:^|\s)@([a-z0-9_]{3,20})(?![a-z0-9_])/gi

// "@" followed by the letters typed so far, right before the caret.
const MENTION_TRIGGER = /(?:^|\s)@([a-z0-9_]{0,20})$/i
export const EVERYONE_NAMES = ['everyone', 'all']
export interface MentionQuery {
  start: number
  query: string
}

export interface TextSegment {
  text: string
  username?: string
}

// Is the caret inside an unfinished "@name"? If so, where does it start?
export function getMentionQuery(text: string, caret: number): MentionQuery | null {
  const match = MENTION_TRIGGER.exec(text.slice(0, caret))
  if (!match) return null

  return { start: caret - match[1].length - 1, query: match[1] }
}

// Splits a message so confirmed mentions can be styled. Unknown "@names" stay plain text.
export function splitMentions(content: string, usernames: string[]): TextSegment[] {
  if (usernames.length === 0) return [{ text: content }]

  const known = new Set(usernames)
  const segments: TextSegment[] = []
  let last = 0

  for (const match of content.matchAll(MENTION_PATTERN)) {
    const username = match[1].toLowerCase()
    if (!known.has(username)) continue

    const end = (match.index ?? 0) + match[0].length
    const start = end - match[1].length - 1

    if (start > last) segments.push({ text: content.slice(last, start) })
    segments.push({ text: content.slice(start, end), username })
    last = end
  }

  if (last < content.length) segments.push({ text: content.slice(last) })
  return segments
}