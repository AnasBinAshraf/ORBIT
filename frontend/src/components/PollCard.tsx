import { useState } from 'react'
import { useCommunityMembers } from '../hooks/useCommunityMembers'
import { useNow } from '../hooks/useNow'
import { useMessageStore } from '../store/message.store'
import { confirmAction } from '../store/confirm.store'
import { getApiError } from '../utils/getApiError'
import type { MessageScope, Poll } from '../types/message'
import styles from '../styles/components/PollCard.module.css'

interface PollCardProps {
  messageId: string
  poll: Poll
  scope: MessageScope
  communityId?: string
  canManage: boolean
  onError: (message: string) => void
}

interface VoterNamesProps {
  communityId?: string
  voterIds: string[]
}

function VoterNames({ communityId, voterIds }: VoterNamesProps) {
  const members = useCommunityMembers(communityId)

  if (!members) return <p className={styles.voters}>Loading voters…</p>

  const names = voterIds.map(
    (id) => members.find((member) => member.userId === id)?.displayName ?? 'Former member',
  )

  return <p className={styles.voters}>{names.join(', ')}</p>
}

function formatClose(iso: string) {
  return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

export default function PollCard({
  messageId,
  poll,
  scope,
  communityId,
  canManage,
  onError,
}: PollCardProps) {
  const votePoll = useMessageStore((s) => s.votePoll)
  const closePoll = useMessageStore((s) => s.closePoll)

  const [isBusy, setIsBusy] = useState(false)
  const [showVoters, setShowVoters] = useState(false)
  const now = useNow(poll.closesAt && !poll.closed ? 30000 : null)

  const closed =
    poll.closed || (poll.closesAt !== null && new Date(poll.closesAt).getTime() <= now)
  const canSeeVoters = !poll.anonymous && poll.totalVoters > 0
  const status = closed ? 'Closed' : poll.closesAt ? `Closes ${formatClose(poll.closesAt)}` : 'Open'

  async function run(action: () => Promise<void>) {
    if (isBusy) return

    setIsBusy(true)
    onError('')

    try {
      await action()
    } catch (err) {
      onError(getApiError(err).message)
    } finally {
      setIsBusy(false)
    }
  }

  function handleVote(optionId: string) {
    const chosen = poll.myVotes.includes(optionId)
    let next: string[]

    if (poll.allowMultiple) {
      next = chosen ? poll.myVotes.filter((id) => id !== optionId) : [...poll.myVotes, optionId]
    } else {
      next = chosen ? [] : [optionId]
    }

    run(() => votePoll(scope, messageId, next))
  }

  async function handleClose() {
    const confirmed = await confirmAction({
      title: 'Close poll',
      message: 'Close this poll? Nobody will be able to vote afterwards.',
      confirmLabel: 'Close poll',
      tone: 'danger',
    })
    if (!confirmed) return

    run(() => closePoll(scope, messageId))
  }

  return (
    <div className={closed ? `${styles.card} ${styles.cardClosed}` : styles.card}>
      <p className={styles.question}>{poll.question}</p>
      <p className={styles.kind}>
        {poll.anonymous ? 'Anonymous' : 'Public'} ·{' '}
        {poll.allowMultiple ? 'Choose one or more' : 'Choose one'}
      </p>

      <ul className={styles.options}>
        {poll.options.map((option) => {
          const selected = poll.myVotes.includes(option._id)
          const percent =
            poll.totalVoters > 0 ? Math.round((option.count / poll.totalVoters) * 100) : 0

          return (
            <li key={option._id}>
              <button
                type="button"
                className={selected ? styles.optionSelected : styles.option}
                onClick={() => handleVote(option._id)}
                disabled={closed || isBusy}
                aria-pressed={selected}
              >
                <span
                  className={selected ? `${styles.bar} ${styles.barSelected}` : styles.bar}
                  style={{ width: `${percent}%` }}
                  aria-hidden="true"
                />
                <span
                  className={poll.allowMultiple ? `${styles.mark} ${styles.markSquare}` : styles.mark}
                  aria-hidden="true"
                />
                <span className={styles.optionText}>
                  {option.text}
                  {selected && <span className={styles.youVoted}>Your vote</span>}
                </span>
                <span className={styles.percent}>{percent}%</span>
                <span className={styles.optionCount}>
                  {option.count} {option.count === 1 ? 'vote' : 'votes'}
                </span>
              </button>

              {showVoters && option.voters && option.voters.length > 0 && (
                <VoterNames communityId={communityId} voterIds={option.voters} />
              )}
            </li>
          )
        })}
      </ul>

      <div className={styles.footer}>
        <span>
          {poll.totalVoters} {poll.totalVoters === 1 ? 'voter' : 'voters'} · {status}
        </span>

        {canSeeVoters && (
          <button
            type="button"
            className={styles.footerButton}
            onClick={() => setShowVoters((value) => !value)}
          >
            {showVoters ? 'Hide voters' : 'Show voters'}
          </button>
        )}

        {canManage && !closed && (
          <button
            type="button"
            className={`${styles.footerButton} ${styles.closeButton}`}
            onClick={handleClose}
            disabled={isBusy}
          >
            Close poll
          </button>
        )}
      </div>
    </div>
  )
}