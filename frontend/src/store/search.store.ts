import { create } from 'zustand'
import type { SearchMode, SearchPage } from '../types/search'

export interface ResultPage extends SearchPage {
  // Which query and scope these results answer.
  key: string
}

export interface SearchFailure {
  key: string
  message: string
}

interface SearchState {
  // Who the search belongs to ("userId:communityId"). Anyone else starts with a clean slate.
  ownerKey: string | null
  query: string
  mode: SearchMode
  page: ResultPage | null
  failure: SearchFailure | null
  claim: (ownerKey: string) => void
  setQuery: (query: string) => void
  setMode: (mode: SearchMode) => void
  setPage: (page: ResultPage) => void
  appendPage: (key: string, more: SearchPage) => void
  setFailure: (failure: SearchFailure | null) => void
}

const blank = { query: '', mode: 'community' as SearchMode, page: null, failure: null }

// Lives in a store (not in the component) so the search survives jumping between channels.
export const useSearchStore = create<SearchState>()((set) => ({
  ownerKey: null,
  ...blank,

  claim(ownerKey) {
    set((state) => (state.ownerKey === ownerKey ? state : { ownerKey, ...blank }))
  },

  setQuery(query) {
    set({ query })
  },

  setMode(mode) {
    set({ mode })
  },

  setPage(page) {
    set({ page, failure: null })
  },

  // "Load more" results, ignored if the query changed while they were loading.
  appendPage(key, more) {
    set((state) =>
      state.page?.key === key
        ? {
            page: {
              ...state.page,
              results: [...state.page.results, ...more.results],
              hasMore: more.hasMore,
            },
          }
        : state,
    )
  },

  setFailure(failure) {
    set({ failure })
  },
}))