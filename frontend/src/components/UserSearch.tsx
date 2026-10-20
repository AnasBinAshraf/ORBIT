import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Avatar from './Avatar'
import { startConversation } from '../services/conversation.service'
import { searchUsers } from '../services/userSearch.service'
import { useBlockStore } from '../store/block.store'
import { useConversationStore } from '../store/conversation.store'
import { getApiError } from '../utils/getApiError'
import type { UserSearchResult } from '../types/userSearch'
import styles from '../styles/components/UserSearch.module.css'

interface Answer {
  term: string
  users: UserSearchResult[]
  error: string
}

const MIN_LENGTH = 2
const DEBOUNCE_MS = 300

export default function UserSearch() {
  const navigate = useNavigate()
  const conversations = useConversationStore((s) => s.conversations)
  const upsertConversation = useConversationStore((s) => s.upsertConversation)
  const blockedUsers = useBlockStore((s) => s.users)
  const blocksLoaded = useBlockStore((s) => s.isLoaded)
  const fetchBlocked = useBlockStore((s) => s.fetchBlocked)
  const unblockUser = useBlockStore((s) => s.unblockUser)

  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [sendError, setSendError] = useState('')

  const term = query.trim()
  const isActive = term.length >= MIN_LENGTH
  const answered = isActive && answer?.term === term

  useEffect(() => {
    fetchBlocked()
  }, [fetchBlocked])

  useEffect(() => {
    if (term.length < MIN_LENGTH) return

    let cancelled = false

    const timer = window.setTimeout(() => {
      searchUsers(term)
        .then((users) => {
          if (!cancelled) setAnswer({ term, users, error: '' })
        })
        .catch((error) => {
          if (!cancelled) setAnswer({ term, users: [], error: getApiError(error).message })
        })
    }, DEBOUNCE_MS)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [term])

  async function handleSend(userId: string) {
    setSendingId(userId)
    setSendError('')

    try {
      const conversation = await startConversation(userId)
      upsertConversation(conversation)

      if (conversation.status === 'active') navigate(`/dms/${conversation._id}`)
    } catch (error) {
      setSendError(getApiError(error).message)
    } finally {
      setSendingId(null)
    }
  }

  async function handleUnblock(userId: string) {
    setSendingId(userId)
    setSendError('')

    try {
      await unblockUser(userId)
    } catch (error) {
      setSendError(getApiError(error).message)
    } finally {
      setSendingId(null)
    }
  }

  function isBlocked(user: UserSearchResult) {
    return blocksLoaded ? blockedUsers.some((b) => b.userId === user.userId) : user.blockedByMe
  }

  function renderAction(user: UserSearchResult) {
    if (isBlocked(user)) {
      return (
        <button
          type="button"
          className={styles.action}
          disabled={sendingId === user.userId}
          onClick={() => handleUnblock(user.userId)}
        >
          Unblock
        </button>
      )
    }

    const conversation = conversations.find((c) => c.user?.userId === user.userId)

    if (!conversation) {
      return (
        <button
          type="button"
          className={styles.action}
          disabled={sendingId === user.userId}
          onClick={() => handleSend(user.userId)}
        >
          {sendingId === user.userId ? 'Sending...' : 'Send request'}
        </button>
      )
    }

    if (conversation.status === 'active') {
      return (
        <Link to={`/dms/${conversation._id}`} className={styles.action}>
          Open chat
        </Link>
      )
    }

    if (conversation.requestedByMe) {
      return (
        <button type="button" className={styles.action} disabled>
          Request sent
        </button>
      )
    }

    return (
      <Link to={`/dms/${conversation._id}`} className={styles.action}>
        Respond
      </Link>
    )
  }

  return (
    <div className={styles.search}>
      <input
        type="search"
        className={styles.input}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Find people by username"
        aria-label="Find people by username"
        maxLength={24}
        autoComplete="off"
      />

      {isActive && !answered && <p className={styles.status}>Searching...</p>}

      {answered && answer.error && (
        <p className={styles.error} role="alert">
          {answer.error}
        </p>
      )}

      {answered && !answer.error && answer.users.length === 0 && (
        <p className={styles.status}>No one found for "{term}".</p>
      )}

      {sendError && (
        <p className={styles.error} role="alert">
          {sendError}
        </p>
      )}

      {answered && answer.users.length > 0 && (
        <ul className={styles.results}>
          {answer.users.map((user) => (
            <li key={user.userId} className={styles.row}>
              <Link to={`/users/${user.userId}`} className={styles.person}>
                <Avatar name={user.displayName} src={user.avatar} size="md" />
                <span className={styles.text}>
                  <span className={styles.name}>{user.displayName}</span>
                  <span className={styles.username}>@{user.username}</span>
                </span>
              </Link>
              {renderAction(user)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}