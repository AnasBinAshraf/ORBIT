export interface MessageAuthor {
  _id: string
  username: string
  displayName: string
  avatar: string
}

export interface Message {
  _id: string
  channel: string
  content: string
  createdAt: string
  editedAt: string | null
  author: MessageAuthor | null
}

export interface MessagePage {
  messages: Message[]
  hasMore: boolean
}