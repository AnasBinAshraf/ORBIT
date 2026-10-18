import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePresenceStore } from '../store/presence.store'
import { changeMemberRole, getMembers } from '../services/community.service'
import { startConversation } from '../services/conversation.service'
import { useAuthStore } from '../store/auth.store'
import { useCommunityStore } from '../store/community.store'
import { useConversationStore } from '../store/conversation.store'
import { getApiError } from '../utils/getApiError'
import Button from './Button'
import Avatar from './Avatar'
import { socket } from '../services/socket'
import type { CommunityMember, CommunityRole } from '../types/community'
import type { ProfileUpdate } from '../types/user'
import styles from '../styles/components/MembersPanel.module.css'

interface MembersPanelProps {
  communityId: string
  isOwner: boolean
}

const ROLE_LABELS: Record<CommunityRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  moderator: 'Mod',
  member: 'Member',
}

const ROLE_ORDER: CommunityRole[] = ['owner', 'admin', 'moderator', 'member']

function sortMembers(list: CommunityMember[]) {
  return [...list].sort(
    (a, b) =>
      ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
      a.joinedAt.localeCompare(b.joinedAt),
  )
}

function getName(member: CommunityMember) {
  return member.displayName || member.username
}

export default function MembersPanel({ communityId, isOwner }: MembersPanelProps) {
  const navigate = useNavigate()
  const currentUserId = useAuthStore((s) => s.user?._id)
  const transferOwnership = useCommunityStore((s) => s.transferOwnership)
  const addConversation = useConversationStore((s) => s.addConversation)

  const [members, setMembers] = useState<CommunityMember[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const [openUserId, setOpenUserId] = useState<string | null>(null)
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  const [messagingUserId, setMessagingUserId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')

  const online = usePresenceStore((s) => s.online)

  const sortedMembers = useMemo(
    () =>
      [...members].sort(
        (a, b) =>
          ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
          Number(Boolean(online[b.userId])) - Number(Boolean(online[a.userId])) ||
          a.joinedAt.localeCompare(b.joinedAt),
      ),
    [members, online],
  )
  const onlineCount = members.filter((m) => online[m.userId]).length

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await getMembers(communityId)
        if (!ignore) setMembers(data)
      } catch (err) {
        if (!ignore) setError(getApiError(err).message)
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    load()

    return () => {
      ignore = true
    }
  }, [communityId, attempt])

  useEffect(() => {
    function upsert({ communityId: id, member }: { communityId: string; member: CommunityMember }) {
      if (id !== communityId) return
      setMembers((current) =>
        sortMembers([...current.filter((m) => m.userId !== member.userId), member]),
      )
    }

    function remove({ communityId: id, userId }: { communityId: string; userId: string }) {
      if (id !== communityId) return
      setMembers((current) => current.filter((m) => m.userId !== userId))
      setOpenUserId((open) => (open === userId ? null : open))
    }

    function reload() {
      setAttempt((n) => n + 1)
    }

    socket.on('member:joined', upsert)
    socket.on('member:updated', upsert)
    socket.on('member:left', remove)
    socket.on('connect', reload)

    return () => {
      socket.off('member:joined', upsert)
      socket.off('member:updated', upsert)
      socket.off('member:left', remove)
      socket.off('connect', reload)
    }
  }, [communityId])

    useEffect(() => {
    function patch({ user }: { user: ProfileUpdate }) {
      setMembers((current) =>
        current.map((m) =>
          m.userId === user.userId
            ? { ...m, displayName: user.displayName, avatar: user.avatar }
            : m,
        ),
      )
    }

    socket.on('user:updated', patch)

    return () => {
      socket.off('user:updated', patch)
    }
  }, [])

  function handleRetry() {
    setError('')
    setIsLoading(true)
    setAttempt((n) => n + 1)
  }

  function toggleMenu(userId: string) {
    setActionError('')
    setOpenUserId((current) => (current === userId ? null : userId))
  }

  async function runAction(member: CommunityMember, action: () => Promise<void>) {
    setActionError('')
    setPendingUserId(member.userId)

    try {
      await action()
      setOpenUserId(null)
      setAttempt((n) => n + 1)
    } catch (err) {
      setActionError(getApiError(err).message)
    } finally {
      setPendingUserId(null)
    }
  }

   function handleRoleChange(member: CommunityMember, role: 'admin' | 'moderator' | 'member') {
    return runAction(member, () => changeMemberRole(communityId, member.userId, role))
  }

  function handleTransfer(member: CommunityMember) {
    const confirmed = window.confirm(
      `Make ${getName(member)} the owner? You will become an admin and cannot undo this yourself.`,
    )
    if (!confirmed) return

    return runAction(member, () => transferOwnership(communityId, member.userId))
  }

  async function handleMessage(member: CommunityMember) {
    setActionError('')
    setMessagingUserId(member.userId)

    try {
      const conversation = await startConversation(member.userId)
      addConversation(conversation)
      navigate(`/dms/${conversation._id}`)
    } catch (err) {
      setActionError(getApiError(err).message)
      setMessagingUserId(null)
    }
  }

  return (
    <aside className={styles.panel}>
      <h2 className={styles.heading}>
        Members{!isLoading && !error && ` — ${members.length} · ${onlineCount} online`}
      </h2>

      {isLoading && <p className={styles.status}>Loading members...</p>}

      {error && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <Button type="button" variant="ghost" onClick={handleRetry}>
            Try again
          </Button>
        </div>
      )}

      {!isLoading && !error && members.length === 0 && (
        <p className={styles.status}>No members yet.</p>
      )}

      {actionError && (
        <p className={styles.actionError} role="alert">
          {actionError}
        </p>
      )}

      <ul className={styles.list}>
        {sortedMembers.map((member) => {
          const isSelf = member.userId === currentUserId
          const canManage = isOwner && !isSelf
          const isOpen = openUserId === member.userId
          const isPending = pendingUserId === member.userId
          const isMessaging = messagingUserId === member.userId

          return (
            <li key={member.userId} className={styles.member}>
              <div className={styles.row}>
                <span className={styles.avatarWrap}>
                  <Avatar name={getName(member)} src={member.avatar} size="md" />
                  <span
                    className={
                      online[member.userId] ? `${styles.dot} ${styles.dotOnline}` : styles.dot
                    }
                    role="img"
                    aria-label={online[member.userId] ? 'Online' : 'Offline'}
                  />
                </span>

                <div className={styles.info}>
                  <Link to={`/users/${member.userId}`} className={styles.name}>
                    {getName(member)}
                  </Link>
                  <span className={styles.username}>@{member.username}</span>
                </div>

                {member.role !== 'member' && (
                  <span className={styles.badge}>{ROLE_LABELS[member.role]}</span>
                )}

                {!isSelf && (
                  <button
                    type="button"
                    className={styles.messageButton}
                    disabled={isMessaging}
                    onClick={() => handleMessage(member)}
                    aria-label={`Message ${getName(member)}`}
                  >
                    {isMessaging ? '...' : 'Message'}
                  </button>
                )}

                {canManage && (
                  <button
                    type="button"
                    className={styles.menuButton}
                    onClick={() => toggleMenu(member.userId)}
                    aria-expanded={isOpen}
                    aria-label={`Manage ${getName(member)}`}
                  >
                    ⋯
                  </button>
                )}
              </div>

              {canManage && isOpen && (
                <div className={styles.actions}>
                  {member.role !== 'admin' && (
                    <button
                      type="button"
                      className={styles.actionButton}
                      disabled={isPending}
                      onClick={() => handleRoleChange(member, 'admin')}
                    >
                      Make admin
                    </button>
                  )}
                  {member.role !== 'moderator' && (
                    <button
                      type="button"
                      className={styles.actionButton}
                      disabled={isPending}
                      onClick={() => handleRoleChange(member, 'moderator')}
                    >
                      Make moderator
                    </button>
                  )}
                  {member.role !== 'member' && (
                    <button
                      type="button"
                      className={styles.actionButton}
                      disabled={isPending}
                      onClick={() => handleRoleChange(member, 'member')}
                    >
                      Make member
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.actionButton}
                    disabled={isPending}
                    onClick={() => handleTransfer(member)}
                  >
                    Make owner
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </aside>
  )
}