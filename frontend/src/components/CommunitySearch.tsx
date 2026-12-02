import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import { searchCommunities } from '../services/community.service'
import { useCommunityStore } from '../store/community.store'
import { getApiError } from '../utils/getApiError'
import type { CommunitySearchResult, JoinStatus } from '../types/community'
import styles from '../styles/components/CommunitySearch.module.css'

interface Answer {
  term: string
  communities: CommunitySearchResult[]
  nextOffset: number | null
  error: string
}

const MIN_LENGTH = 2
const DEBOUNCE_MS = 300

function formatMembers(count: number) {
  return `${count} ${count === 1 ? 'member' : 'members'}`
}

export default function CommunitySearch() {
  const joinPublicCommunity = useCommunityStore((s) => s.joinPublicCommunity)

  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [statuses, setStatuses] = useState<Record<string, JoinStatus>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [actionError, setActionError] = useState('')

  const term = query.trim()
  const isActive = term.length >= MIN_LENGTH
  const answered = isActive && answer?.term === term

  useEffect(() => {
    if (term.length < MIN_LENGTH) return

    let cancelled = false

    const timer = window.setTimeout(() => {
      searchCommunities(term, 0)
        .then((page) => {
          if (!cancelled) {
            setAnswer({ term, communities: page.communities, nextOffset: page.nextOffset, error: '' })
          }
        })
        .catch((error) => {
          if (!cancelled) {
            setAnswer({ term, communities: [], nextOffset: null, error: getApiError(error).message })
          }
        })
    }, DEBOUNCE_MS)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [term])

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') event.preventDefault()
  }

  async function handleLoadMore() {
    if (!answer || answer.nextOffset === null) return

    const requested = answer.term

    setLoadingMore(true)
    setActionError('')

    try {
      const page = await searchCommunities(requested, answer.nextOffset)

      setAnswer((current) => {
        if (!current || current.term !== requested) return current

        const known = new Set(current.communities.map((community) => community._id))
        const fresh = page.communities.filter((community) => !known.has(community._id))

        return {
          ...current,
          communities: [...current.communities, ...fresh],
          nextOffset: page.nextOffset,
        }
      })
    } catch (error) {
      setActionError(getApiError(error).message)
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleJoin(community: CommunitySearchResult) {
    setBusyId(community._id)
    setActionError('')

    try {
      const result = await joinPublicCommunity(community._id)
      const status: JoinStatus = result.status === 'joined' ? 'member' : 'pending'

      setStatuses((current) => ({ ...current, [community._id]: status }))
    } catch (error) {
      setActionError(getApiError(error).message)
    } finally {
      setBusyId(null)
    }
  }

  function renderAction(community: CommunitySearchResult) {
    const status = statuses[community._id] ?? community.status

    if (status === 'member') {
      return (
        <Link to={`/communities/${community._id}`} className={styles.action}>
          Open
        </Link>
      )
    }

    if (status === 'pending') {
      return (
        <button type="button" className={styles.action} disabled>
          Request sent
        </button>
      )
    }

    return (
      <button
        type="button"
        className={styles.action}
        disabled={busyId === community._id}
        onClick={() => handleJoin(community)}
      >
        {busyId === community._id
          ? 'Sending…'
          : community.joinMode === 'approval'
            ? 'Ask to join'
            : 'Join'}
      </button>
    )
  }

  return (
    <div className={styles.search}>
      <h4 className={styles.heading}>Or discover public communities</h4>

      <input
        type="search"
        className={styles.input}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search by community name"
        aria-label="Search public communities"
        maxLength={50}
        autoComplete="off"
      />

      {isActive && !answered && <p className={styles.status}>Searching…</p>}

      {answered && answer.error && (
        <p className={styles.error} role="alert">
          {answer.error}
        </p>
      )}

      {answered && !answer.error && answer.communities.length === 0 && (
        <p className={styles.status}>No public communities found for “{term}”.</p>
      )}

      {actionError && (
        <p className={styles.error} role="alert">
          {actionError}
        </p>
      )}

      {answered && answer.communities.length > 0 && (
        <ul className={styles.results}>
          {answer.communities.map((community) => (
            <li key={community._id} className={styles.row}>
              <Avatar name={community.name} src={community.icon} size="md" />
              <div className={styles.text}>
                <span className={styles.name}>{community.name}</span>
                <span className={styles.meta}>
                  {formatMembers(community.memberCount)}
                  {community.joinMode === 'approval' && ' · Approval required'}
                </span>
                {community.description && (
                  <span className={styles.description}>{community.description}</span>
                )}
              </div>
              {renderAction(community)}
            </li>
          ))}
        </ul>
      )}

      {answered && answer.nextOffset !== null && (
        <button
          type="button"
          className={styles.more}
          disabled={loadingMore}
          onClick={handleLoadMore}
        >
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  )
}