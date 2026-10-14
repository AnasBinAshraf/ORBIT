export interface MessageAuthor {
  _id: string
  username: string
  displayName: string
  avatar: string
}

export interface Message {
  _id: string
  channel: string | null
  conversation?: string | null
  content: string
  createdAt: string
  editedAt: string | null
  author: MessageAuthor | null
}

export interface MessagePage {
  messages: Message[]
  hasMore: boolean
}

// Where a list of messages lives: a channel or a direct conversation.
export interface MessageScope {
  id: string
  basePath: string
}