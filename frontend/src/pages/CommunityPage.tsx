import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../components/Button'
import CreateChannelForm from '../components/CreateChannelForm'
import InviteCode from '../components/InviteCode'
import MembersPanel from '../components/MembersPanel'
import { useCommunityStore } from '../store/community.store'
import { useChannelStore } from '../store/channel.store'
import { getApiError } from '../utils/getApiError'
import type { Channel } from '../types/channel'
import styles from '../styles/CommunityPage.module.css'

export default function CommunityPage() {
  const navigate = useNavigate()
  const { communityId } = useParams<{ communityId: string }>()

  const communities = useCommunityStore((s) =>s.communities)
  const fetchCommunities = useCommunityStore((s) => s.fetchCommunities)
  const leaveCommunity = useCommunityStore((s)=> s.leaveCommunity)
  const deleteCommunity = useCommunityStore((s) => s.deleteCommunity)

  const channels = useChannelStore((s) => s.channels)
  const isLoading = useChannelStore((s) => s.isLoading)
  const error = useChannelStore((s) => s.error)
  const fetchChannels = useChannelStore((s) =>s.fetchChannels)
  const deleteChannel = useChannelStore((s) =>s.deleteChannel)

  const [showForm, setShowForm] = useState(false)
  const [actionError, setActionError] = useState('')
  const [leaveError, setLeaveError] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const community = communities.find((c) => c._id === communityId)
  const canManage = community?.role === 'owner' || community?.role === 'admin'
  const isOwner = community?.role === 'owner'

  useEffect(() => {
    if (communityId) fetchChannels(communityId)
  }, [communityId, fetchChannels])

  useEffect(() => {
    if (communities.length === 0) fetchCommunities()
  }, [communities.length, fetchCommunities])

  function handleRetry() {
    if (communityId) fetchChannels(communityId)
  }

  async function handleDelete(channel: Channel) {
    if (!communityId) return
    if (!window.confirm(`Delete #${channel.name}? This cannot be undone.`)) return

    setActionError('')

    try {
      await deleteChannel(communityId, channel._id)
    } catch (err) {
      setActionError(getApiError(err).message)
    }
  }

  async function handleLeave() {
    if (!communityId || !community) return
    if (!window.confirm(`Leave ${community.name}? You can rejoin with an invite code.`)) return

    setLeaveError('')

    try {
      await leaveCommunity(communityId)
      navigate('/dashboard')
    } catch (err) {
      setLeaveError(getApiError(err).message)
    }
  }

  async function handleDeleteCommunity() {
    if (!communityId || !community) return

    const confirmed = window.confirm(
      `Delete ${community.name}? All channels and memberships will be removed permanently. This cannot be undone.`,
    )
    if (!confirmed) return

    setDeleteError('')

    try {
      await deleteCommunity(communityId)
      navigate('/dashboard')
    } catch (err) {
      setDeleteError(getApiError(err).message)
    }
  }

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <Link to="/dashboard" className={styles.back}>
          ← All communities
        </Link>
        <h1 className={styles.communityName}>{community?.name ?? 'Loading...'}</h1>

        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionLabel}>Channels</h2>
          {canManage && !showForm && (
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => setShowForm(true)}
              aria-label="Create channel"
            >
              +
            </button>
          )}
        </div>

        {showForm && communityId && (
          <CreateChannelForm communityId={communityId} onClose={() => setShowForm(false)} />
        )}

        {isLoading && <p className={styles.status}>Loading channels...</p>}

        {error && (
          <div className={styles.error} role="alert">
            <p>{error}</p>
            <Button type="button" variant="ghost" onClick={handleRetry}>
              Try again
            </Button>
          </div>
        )}

        {actionError && (
          <p className={styles.actionError} role="alert">
            {actionError}
          </p>
        )}

        <ul className={styles.channelList}>
          {channels.map((channel) => (
            <li key={channel._id} className={styles.channel}>
              <span>
                <span className={styles.hash}>#</span>
                {channel.name}
              </span>
              {canManage && channels.length > 1 && (
                <button
                  type="button"
                  className={styles.deleteButton}
                  onClick={() => handleDelete(channel)}
                  aria-label={`Delete ${channel.name}`}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>

        {community && (
          <div className={styles.footer}>
            {canManage && communityId && <InviteCode key={communityId} communityId={communityId} />}

            {isOwner ? (
              <>
                <p className={styles.note}>
                  You own this community. Transfer ownership to another member before leaving.
                </p>
                <button
                  type="button"
                  className={styles.dangerButton}
                  onClick={handleDeleteCommunity}
                >
                  Delete community
                </button>
              </>
            ) : (
              <Button type="button" variant="ghost" onClick={handleLeave}>
                Leave community
              </Button>
            )}

            {leaveError && (
              <p className={styles.actionError} role="alert">
                {leaveError}
              </p>
            )}

            {deleteError && (
              <p className={styles.actionError} role="alert">
                {deleteError}
              </p>
            )}
          </div>
        )}
      </aside>

      <main className={styles.main}>
        <p className={styles.placeholder}>Messaging is coming soon.</p>
      </main>

            <main className={styles.main}>
              <p className={styles.placeholder}>Messaging is coming soon.</p>
            </main>

            {communityId && <MembersPanel key={communityId} communityId={communityId} isOwner={isOwner} />}
    </div>
  )
}