export interface MessageAuthor {
  _id: string
  username: string
  displayName: string
  avatar: string
}


export interface Attachment {
  url: string
  fileName: string
  mimeType: string
  size: number
  kind: 'image' | 'pdf' | 'audio'
  duration?: number
 waveform?: number[]
}

export interface Reaction {
  emoji: string
  users: string[]
}

export interface Mention {
  userId: string
  username: string
}

export interface PollOption {
  _id: string
  text: string
  count: number
  voters?: string[]
}

export interface Poll {
  _id: string
  question: string
  allowMultiple: boolean
  anonymous: boolean
  closesAt: string | null
  closedAt: string | null
  closed: boolean
  totalVoters: number
  options: PollOption[]
  myVotes: string[]
}

export interface CreatePollPayload {
  question: string
  options: string[]
  allowMultiple: boolean
  anonymous: boolean
  closesAt: string | null
}

export interface ScheduleDay {
  start: string
  end: string
}

export interface ScheduleResponseEntry {
  userId: string
  cells: number[]
}

export interface ScheduleSuggestion {
  start: string
  end?: string
  users: string[]
  full?: number
  partial?: number
  count?: number
}

export interface Schedule {
  _id: string
  title: string
  mode: 'time' | 'day'
  days: ScheduleDay[]
  slotMinutes: number | null
  lengthMinutes: number | null
  fixedStart: string | null
  closed: boolean
  closedAt: string | null
  totalResponders: number
  responses: ScheduleResponseEntry[]
  best: ScheduleSuggestion[]
  myCells: number[]
}

export interface CreateSchedulePayload {
  title: string
  mode: 'time' | 'day'
  days: ScheduleDay[]
  slotMinutes?: number
  lengthMinutes?: number
}
export interface MessageReply {
  _id: string
  state: 'available' | 'deleted' | 'unavailable'
  authorId: string | null
  authorName: string
  snippet: string
}
export interface Message {
  _id: string
  channel: string | null
  conversation?: string | null
  content: string
  kind?: 'text' | 'poll' | 'schedule'
  poll?: Poll | null
  schedule?: Schedule | null
  replyTo?: MessageReply | null
  attachments: Attachment[]
  reactions: Reaction[]
  mentions: Mention[]
  mentionsAll?: boolean
  createdAt: string
  editedAt: string | null
  editableUntil?: string
  deleted?: boolean
  deletedByName?: string | null
  author: MessageAuthor | null
}

export interface BulkDeleteResult {
  deleted: Message[]
  removed: string[]
  skipped: number
}
export interface MessagePage {
  messages: Message[]
  hasMore: boolean
  hasNewer?: boolean
}

// Where a list of messages lives: a channel or a direct conversation.
export interface MessageScope {
  id: string
  basePath: string
}


export interface PendingMessage {
  localId: string
  scopeId: string
  basePath: string
  content: string
  replyTo?: string
  file?: File
  duration?: number
  waveform?: number[]
  progress?: number
  status: 'sending' | 'failed'
  error: string
  createdAt: string
}