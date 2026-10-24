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
  kind: 'image' | 'pdf'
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
export interface Message {
  _id: string
  channel: string | null
  conversation?: string | null
  content: string
  kind?: 'text' | 'poll'
  poll?: Poll | null
  attachments: Attachment[]
  reactions: Reaction[]
  mentions: Mention[]
  createdAt: string
  editedAt: string | null
  author: MessageAuthor | null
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