import type { MessageAuthor } from './message'

export type SearchMode = 'channel' | 'community'

export interface SearchResult {
  _id: string
  content: string
  createdAt: string
  channel: { _id: string; name: string }
  author: MessageAuthor | null
}

export interface SearchPage {
  results: SearchResult[]
  hasMore: boolean
}