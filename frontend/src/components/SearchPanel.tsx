import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAnchoredPopup } from '../hooks/useAnchoredPopup'
import * as searchService from '../services/search.service'
import { useAuthStore } from '../store/auth.store'
import { useSearchStore } from '../store/search.store'
import { getApiError } from '../utils/getApiError'
import { timeAgo } from '../utils/timeAgo'
import type { SearchMode, SearchResult } from '../types/search'
import Button from './Button'
import styles from '../styles/components/SearchPanel.module.css'

interface SearchPanelProps {
  communityId: string
  channelId: string
  channelName: string
}

const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 300

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Wraps the searched words in <mark>. Skips -excluded words and strips quotes,
// because MongoDB treats both specially.
function highlight(text: string, query: string): ReactNode {
  const terms = query
    .split(/\s+/)
    .map((term) => term.replace(/"/g, ''))
    .filter((term) => term.length >= MIN_QUERY_LENGTH && !term.startsWith('-'))

  if (terms.length === 0) return text

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi')

  // With one capture group, split puts the matches at the odd positions.
  return text.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className={styles.match}>
        {part}
      </mark>
    ) : (
      part
    ),
  )
}

function groupByChannel(results: SearchResult[]) {
  const groups = new Map<string, { name: string; items: SearchResult[] }>()

  for (const result of results) {
    const group = groups.get(result.channel._id) ?? { name: result.channel.name, items: [] }
    group.items.push(result)
    groups.set(result.channel._id, group)
  }

  return [...groups].map(([id, group]) => ({ id, ...group }))
}

function authorName(result: SearchResult) {
  return result.author ? result.author.displayName || result.author.username : 'Deleted user'
}

function scopeClass(active: boolean) {
  return active ? `${styles.scopeButton} ${styles.scopeActive}` : styles.scopeButton
}

export default function SearchPanel({ communityId, channelId, channelName }: SearchPanelProps) {
  const navigate = useNavigate()
  const userId = useAuthStore((s) => s.user?._id) ?? ''
  const ownerKey = `${userId}:${communityId}`

  // Until claim() runs, another community's search must not show up here.
  const query = useSearchStore((s) => (s.ownerKey === ownerKey ? s.query : ''))
  const mode = useSearchStore((s) => (s.ownerKey === ownerKey ? s.mode : 'community'))
  const page = useSearchStore((s) => (s.ownerKey === ownerKey ? s.page : null))
  const failure = useSearchStore((s) => (s.ownerKey === ownerKey ? s.failure : null))
  const claim = useSearchStore((s) => s.claim)
  const setQuery = useSearchStore((s) => s.setQuery)
  const setMode = useSearchStore((s) => s.setMode)
  const setPage = useSearchStore((s) => s.setPage)
  const appendPage = useSearchStore((s) => s.appendPage)
  const setFailure = useSearchStore((s) => s.setFailure)

  const [open, setOpen] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // The results box is drawn on top of the whole page, so no parent can cut it off.
  const panelStyle = useAnchoredPopup({
    open,
    anchorRef: inputRef,
    placement: 'below',
    align: 'end',
    preferredWidth: 480,
    preferredMaxHeight: 448,
  })

  const trimmed = query.trim()
  const active = trimmed.length >= MIN_QUERY_LENGTH
  const filterChannel = mode === 'channel' ? channelId : undefined
  const key = `${filterChannel ?? 'all'}:${trimmed}`
  const isCurrent = page?.key === key
  const failureMessage = failure?.key === key ? failure.message : null
  const failed = failureMessage !== null

  useEffect(() => {
    claim(ownerKey)
  }, [claim, ownerKey])

  // Debounced search. Results already in the store for this exact query are reused.
  useEffect(() => {
    if (!active || isCurrent || failed) return

    let cancelled = false

    const timer = window.setTimeout(async () => {
      try {
        const data = await searchService.searchMessages(communityId, {
          q: trimmed,
          channelId: filterChannel,
        })
        if (!cancelled) setPage({ key, ...data })
      } catch (error) {
        if (!cancelled) setFailure({ key, message: getApiError(error).message })
      }
    }, DEBOUNCE_MS)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [active, isCurrent, failed, key, trimmed, filterChannel, communityId, setPage, setFailure])

  // Close on Escape or when clicking anywhere outside the search box and the results box.
  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value)
    setMoreError('')
    setOpen(true)
  }

  function handleMode(next: SearchMode) {
    setMode(next)
    setMoreError('')
  }

  async function handleLoadMore() {
    const last = page?.results[page.results.length - 1]
    if (!last || isLoadingMore) return

    setIsLoadingMore(true)
    setMoreError('')

    try {
      const more = await searchService.searchMessages(communityId, {
        q: trimmed,
        channelId: filterChannel,
        before: last._id,
      })
      appendPage(key, more)
    } catch (error) {
      setMoreError(getApiError(error).message)
    } finally {
      setIsLoadingMore(false)
    }
  }

  // The ?message= part tells ChannelChat which message to open and highlight.
  function handleSelect(result: SearchResult) {
    setOpen(false)
    navigate(`/communities/${communityId}/channels/${result.channel._id}?message=${result._id}`)
  }

  function renderBody() {
    if (!active) return <p className={styles.hint}>Type at least 2 characters.</p>

    if (failed) {
      return (
        <div className={styles.state} role="alert">
          <p>{failureMessage}</p>
          <Button type="button" variant="ghost" onClick={() => setFailure(null)}>
            Try again
          </Button>
        </div>
      )
    }

    if (!isCurrent || !page) return <p className={styles.hint}>Searching…</p>

    if (page.results.length === 0) {
      return <p className={styles.hint}>No messages found for &ldquo;{trimmed}&rdquo;.</p>
    }

    const groups = groupByChannel(page.results)
    const more = page.hasMore ? '+' : ''

    return (
      <>
        <p className={styles.summary}>
          {groups.length === 1 ? 'Matches in 1 channel' : `Matches in ${groups.length} channels`}
          {page.hasMore && ' so far'}
        </p>

        {groups.map((group) => (
          <section key={group.id} className={styles.group}>
            <h3 className={styles.groupTitle}>
              <span className={styles.hash}>#</span>
              {group.name}
              <span className={styles.count}>
                {group.items.length}
                {more}
              </span>
            </h3>

            <ul className={styles.results}>
              {group.items.map((result) => (
                <li key={result._id}>
                  <button
                    type="button"
                    className={styles.result}
                    onClick={() => handleSelect(result)}
                  >
                    <span className={styles.meta}>
                      <span className={styles.author}>{authorName(result)}</span>
                      <time
                        dateTime={result.createdAt}
                        title={new Date(result.createdAt).toLocaleString()}
                      >
                        {timeAgo(result.createdAt)}
                      </time>
                    </span>
                    <span className={styles.snippet}>{highlight(result.content, trimmed)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {moreError && (
          <p className={styles.moreError} role="alert">
            {moreError}
          </p>
        )}

        {page.hasMore && (
          <Button type="button" variant="ghost" onClick={handleLoadMore} loading={isLoadingMore}>
            Load more results
          </Button>
        )}
      </>
    )
  }

  return (
    <div className={styles.search} ref={rootRef}>
      <input
        ref={inputRef}
        type="search"
        className={styles.input}
        value={query}
        onChange={handleChange}
        onFocus={() => setOpen(true)}
        placeholder={mode === 'channel' ? `Search #${channelName}` : 'Search this community'}
        aria-label="Search messages"
        maxLength={100}
      />

      {open &&
        panelStyle &&
        createPortal(
          <div
            className={styles.panel}
            ref={panelRef}
            style={panelStyle}
            role="region"
            aria-label="Search results"
          >
            <div className={styles.scope} role="group" aria-label="Search in">
              <button
                type="button"
                className={scopeClass(mode === 'channel')}
                aria-pressed={mode === 'channel'}
                onClick={() => handleMode('channel')}
              >
                #{channelName}
              </button>
              <button
                type="button"
                className={scopeClass(mode === 'community')}
                aria-pressed={mode === 'community'}
                onClick={() => handleMode('community')}
              >
                Whole community
              </button>
            </div>

            {renderBody()}
          </div>,
          document.body,
        )}
    </div>
  )
}