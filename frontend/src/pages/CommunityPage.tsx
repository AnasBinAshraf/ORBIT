import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link, useMatch, useNavigate, useParams } from 'react-router-dom'
import ActivityLog from '../components/ActivityLog'
import Button from '../components/Button'
import CreateChannelForm from '../components/CreateChannelForm'
import InviteCode from '../components/InviteCode'
import MembersPanel from '../components/MembersPanel'
import { useCommunityStore } from '../store/community.store'
import { confirmAction } from '../store/confirm.store'
import { useChannelStore } from '../store/channel.store'
import { getApiError } from '../utils/getApiError'
import { accessLabel } from '../utils/channelAccess'
import type { Channel } from '../types/channel'
import ChannelChat from '../components/ChannelChat'
import Avatar from '../components/Avatar'
import CommunityProfile from '../components/CommunityProfile'
import ProjectsView from '../components/ProjectsView'
import UnreadBadge from '../components/UnreadBadge'
import { LockIcon, MegaphoneIcon, SpeakerIcon } from '../components/Icons'
import styles from '../styles/CommunityPage.module.css'
import { useCommunityRealtime } from '../hooks/useCommunityRealtime'
import { usePresence } from '../hooks/usePresence'
import { voiceClient } from '../services/voice.service'
import { useVoiceStore } from '../store/voice.store'
import { useTeamRealtime } from '../hooks/useTeamRealtime'
import TeamSections from '../components/TeamSections'
import TeamView from '../components/TeamView'

type Drawer = 'channels' | 'members' | null
type Panel = 'channels' | 'members'

// Wide screens: which side panels the user has slid out of the way (remembered between visits)
const PANELS_KEY = 'orbit.community.hiddenPanels'

function loadHiddenPanels(): Record<Panel, boolean> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PANELS_KEY) ?? '{}') as Partial<
      Record<Panel, boolean>
    >

    return { channels: saved.channels === true, members: saved.members === true }
  } catch {
    // Storage can be blocked or hold something unreadable: start with both panels open
    return { channels: false, members: false }
  }
}

export default function CommunityPage() {
  const navigate = useNavigate()
  const { communityId, channelId } = useParams<{ communityId: string; channelId: string }>()
  usePresence(communityId)
  useCommunityRealtime(communityId)
  useTeamRealtime(communityId)
  const isActivityView = useMatch('/communities/:communityId/activity') !== null
  const isProfileView = useMatch('/communities/:communityId/profile') !== null
  const isProjectsView = useMatch('/communities/:communityId/projects/*') !== null
  const teamId = useMatch('/communities/:communityId/teams/:teamId/*')?.params.teamId
  const isTeamView = teamId !== undefined
  const isTeamProjects = useMatch('/communities/:communityId/teams/:teamId/projects/*') !== null
  const communities = useCommunityStore((s) => s.communities)
  const fetchCommunities = useCommunityStore((s) => s.fetchCommunities)
  const leaveCommunity = useCommunityStore((s) => s.leaveCommunity)
  const deleteCommunity = useCommunityStore((s) => s.deleteCommunity)

  const channels = useChannelStore((s) => s.channels)
  const channelsCommunityId = useChannelStore((s) => s.communityId)
  const isLoading = useChannelStore((s) => s.isLoading)
  const error = useChannelStore((s) => s.error)
  const fetchChannels = useChannelStore((s) => s.fetchChannels)
  const deleteChannel = useChannelStore((s) => s.deleteChannel)
  const setAnnouncementOnly = useChannelStore((s) => s.setAnnouncementOnly)
  const voiceParticipants = useVoiceStore((s) => s.participants)
  const activeVoiceChannelId = useVoiceStore((s) => s.activeChannelId)
  const speaking = useVoiceStore((s) => s.speaking)

  const [showForm, setShowForm] = useState(false)
  const [actionError, setActionError] = useState('')
  const [leaveError, setLeaveError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  // Narrow windows (1100px and below): which slide-in panel is open.
  const [drawer, setDrawer] = useState<Drawer>(null)
  // Wide windows: which docked panels are slid out of the way.
  const [hidden, setHidden] = useState(loadHiddenPanels)

  const community = communities.find((c) => c._id === communityId)
  const canManage = community?.role === 'owner' || community?.role === 'admin'
  const isOwner = community?.role === 'owner'
  const communityChannels = channels.filter((c) => !c.team)
  const textChannels = communityChannels.filter((c) => c.type !== 'voice')
  const voiceChannels = communityChannels.filter((c) => c.type === 'voice')
  const activeChannel = channels.find((c) => c._id === channelId && c.type !== 'voice')

  useEffect(() => {
    if (communityId) fetchChannels(communityId)
  }, [communityId, fetchChannels])

  useEffect(() => {
    if (communities.length === 0) fetchCommunities()
  }, [communities.length, fetchCommunities])

  useEffect(() => {
    if (!communityId || isLoading || channels.length === 0) return
    if (channelsCommunityId !== communityId) return
    const firstText = channels.find((c) => c.type !== 'voice' && !c.team)
    if (!firstText) return
    if (channels.some((c) => c._id === channelId && c.type !== 'voice')) return
    if (isActivityView || isProfileView || isProjectsView || isTeamView) return

    navigate(`/communities/${communityId}/channels/${firstText._id}`, { replace: true })
  }, [
    isActivityView,
    isProfileView,
    isProjectsView,
    isTeamView,
    communityId,
    channelId,
    channels,
    channelsCommunityId,
    isLoading,
    navigate,
  ])

  useEffect(() => {
    try {
      window.localStorage.setItem(PANELS_KEY, JSON.stringify(hidden))
    } catch {
      // Not remembering the choice is fine
    }
  }, [hidden])

  // Escape closes an open drawer.
  useEffect(() => {
    if (!drawer) return

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawer(null)
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [drawer])

  function toggleDrawer(which: Panel) {
    setDrawer((current) => (current === which ? null : which))
  }

  function togglePanel(which: Panel) {
    setHidden((current) => ({ ...current, [which]: !current[which] }))
  }

  // Tapping any link inside a drawer (a channel, Activity, a profile…) closes it.
  function closeOnLink(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest('a')) setDrawer(null)
  }

  function handleRetry() {
    if (communityId) fetchChannels(communityId)
  }

  function handleJoinVoice(channel: Channel) {
    if (!communityId) return

    voiceClient.join({ communityId, channelId: channel._id, channelName: channel.name })
  }

  async function handleDelete(channel: Channel) {
    if (!communityId) return

    const confirmed = await confirmAction({
      title: 'Delete channel',
      message: `Delete #${channel.name}? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    setActionError('')

    try {
      await deleteChannel(communityId, channel._id)
    } catch (err) {
      setActionError(getApiError(err).message)
    }
  }
  async function handleToggleAnnouncement(channel: Channel) {
    if (!communityId) return

    setActionError('')

    try {
      await setAnnouncementOnly(communityId, channel._id, !channel.announcementOnly)
    } catch (err) {
      setActionError(getApiError(err).message)
    }
  }
  async function handleLeave() {
    if (!communityId || !community) return

    const confirmed = await confirmAction({
      title: 'Leave community',
      message: `Leave ${community.name}? You can rejoin with an invite code.`,
      confirmLabel: 'Leave',
    })
    if (!confirmed) return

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

    const confirmed = await confirmAction({
      title: 'Delete community',
      message: `Delete ${community.name}? All channels, messages and memberships will be removed permanently. This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    setDeleteError('')

    try {
      await deleteCommunity(communityId)
      navigate('/dashboard')
    } catch (err) {
      setDeleteError(getApiError(err).message)
    }
  }

  const layoutClass = [
    styles.layout,
    hidden.channels ? styles.layoutLeftHidden : '',
    hidden.members ? styles.layoutRightHidden : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={layoutClass}>
      {/* Narrow windows only: hidden on wide screens by CSS */}
      <header className={styles.topbar}>
        <Link to="/dashboard" className={styles.topbarBack} aria-label="All communities">
          ←
        </Link>
        <span className={styles.topbarName}>{community?.name ?? 'Loading…'}</span>
        <button
          type="button"
          className={styles.topbarButton}
          onClick={() => toggleDrawer('channels')}
          aria-expanded={drawer === 'channels'}
          aria-controls="community-sidebar"
        >
          Channels
        </button>
        <button
          type="button"
          className={styles.topbarButton}
          onClick={() => toggleDrawer('members')}
          aria-expanded={drawer === 'members'}
          aria-controls="community-members"
        >
          Members
        </button>
      </header>

      {drawer && (
        <button
          type="button"
          className={styles.backdrop}
          onClick={() => setDrawer(null)}
          aria-label="Close menu"
        />
      )}

      {hidden.channels && (
        <button
          type="button"
          className={`${styles.rail} ${styles.railLeft}`}
          onClick={() => togglePanel('channels')}
          aria-label="Show channels"
          aria-controls="community-sidebar"
          aria-expanded="false"
        >
          <span className={styles.railChevron} aria-hidden="true">
            ›
          </span>
          <span className={styles.railLabel}>Channels</span>
        </button>
      )}

      <aside
        id="community-sidebar"
        className={
          drawer === 'channels' ? `${styles.sidebar} ${styles.drawerOpen}` : styles.sidebar
        }
        onClick={closeOnLink}
      >
        <div className={styles.sidebarTop}>
          <Link to="/dashboard" className={styles.back}>
            ← All communities
          </Link>
          <button
            type="button"
            className={styles.collapseButton}
            onClick={() => togglePanel('channels')}
            aria-label="Hide channels"
            aria-controls="community-sidebar"
            aria-expanded="true"
          >
            ‹
          </button>
        </div>
        {community && communityId ? (
          <Link to={`/communities/${communityId}/profile`} className={styles.communityHeader}>
            <Avatar name={community.name} src={community.icon} size="md" />
            <h1 className={styles.communityName}>{community.name}</h1>
          </Link>
        ) : (
          <h1 className={styles.communityName}>Loading…</h1>
        )}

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

        {isLoading && <p className={styles.status}>Loading channels…</p>}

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
          {textChannels.map((channel) => {
            const isActive = channel._id === channelId

            return (
              <li
                key={channel._id}
                className={isActive ? `${styles.channel} ${styles.activeChannel}` : styles.channel}
              >
                <Link
                  to={`/communities/${communityId}/channels/${channel._id}`}
                  className={styles.channelLink}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className={styles.hash}>#</span>
                  {channel.name}
                  {channel.minRole !== 'member' && (
                    <span
                      className={styles.lock}
                      role="img"
                      title={accessLabel(channel.minRole)}
                      aria-label={accessLabel(channel.minRole)}
                    >
                      <LockIcon />
                    </span>
                  )}
                                  {channel.announcementOnly && (
                    <span
                      className={styles.lock}
                      role="img"
                      title="Announcement channel"
                      aria-label="Announcement channel"
                    >
                      <MegaphoneIcon />
                    </span>
                  )}
                  <UnreadBadge count={isActive ? 0 : channel.unreadCount} />
                </Link>
                                {canManage && (
                  <button
                    type="button"
                    className={styles.announceButton}
                    onClick={() => handleToggleAnnouncement(channel)}
                    aria-label={
                      channel.announcementOnly
                        ? `Let everyone post in ${channel.name}`
                        : `Make ${channel.name} announcement-only`
                    }
                    title={
                      channel.announcementOnly
                        ? 'Let everyone post'
                        : 'Make announcement-only'
                    }
                  >
                    <MegaphoneIcon />
                  </button>
                )}
                {canManage && textChannels.length > 1 && (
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
            )
          })}
        </ul>

        {voiceChannels.length > 0 && (
          <>
            <div className={`${styles.sectionHeader} ${styles.voiceHeader}`}>
              <h2 className={styles.sectionLabel}>Voice</h2>
            </div>
            <ul className={styles.channelList}>
              {voiceChannels.map((channel) => {
                const people = voiceParticipants[channel._id] ?? []

                return (
                  <li key={channel._id}>
                    <div className={styles.channel}>
                      <button
                        type="button"
                        className={`${styles.channelLink} ${styles.voiceButton}`}
                        onClick={() => handleJoinVoice(channel)}
                        disabled={activeVoiceChannelId === channel._id}
                      >
                        <span className={styles.hash} aria-hidden="true">
                          <SpeakerIcon />
                        </span>
                        {channel.name}
                        {channel.minRole !== 'member' && (
                          <span
                            className={styles.lock}
                            role="img"
                            title={accessLabel(channel.minRole)}
                            aria-label={accessLabel(channel.minRole)}
                          >
                            <LockIcon />
                          </span>
                        )}
                      </button>
                      {canManage && (
                        <button
                          type="button"
                          className={styles.deleteButton}
                          onClick={() => handleDelete(channel)}
                          aria-label={`Delete ${channel.name}`}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    {people.length > 0 && (
                      <ul className={styles.voiceParticipants}>
                        {people.map((person) => {
                          const level = speaking[person.userId] ?? 0
                          const className =
                            level > 0
                              ? `${styles.voicePerson} ${styles.speaking} ${styles[`level${level}`]}`
                              : styles.voicePerson

                          return (
                            <li key={person.userId} className={className}>
                              <span className={styles.voiceDot} aria-hidden="true" />
                              {person.displayName}
                              {level > 0 && <span className={styles.srOnly}> (speaking)</span>}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
        {communityId && (
          <Link
            to={`/communities/${communityId}/activity`}
            className={
              isActivityView ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
            }
            aria-current={isActivityView ? 'page' : undefined}
          >
            Activity
          </Link>
        )}
        {communityId && (
          <Link
            to={`/communities/${communityId}/projects`}
            className={
              isProjectsView ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
            }
            aria-current={isProjectsView ? 'page' : undefined}
          >
            Projects
          </Link>
        )}
        {communityId && (
          <TeamSections
            communityId={communityId}
            activeChannelId={channelId}
            activeTeamId={teamId}
            canCreate={canManage}
            onJoinVoice={handleJoinVoice}
          />
        )}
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
        {communityId && isActivityView ? (
          <ActivityLog key={communityId} communityId={communityId} />
        ) : communityId && teamId && isTeamProjects ? (
          <ProjectsView key={`${communityId}:${teamId}`} communityId={communityId} teamId={teamId} />
        ) : communityId && teamId ? (
          <TeamView key={teamId} communityId={communityId} teamId={teamId} />
        ) : communityId && isProjectsView ? (
          <ProjectsView key={communityId} communityId={communityId} />
        ) : communityId && isProfileView ? (
          <CommunityProfile key={communityId} communityId={communityId} />
        ) : communityId && activeChannel ? (
          <ChannelChat
            key={activeChannel._id}
            communityId={communityId}
            channelId={activeChannel._id}
            channelName={activeChannel.name}
          />
        ) : (
          <p className={styles.placeholder}>Loading…</p>
        )}
      </main>

      {communityId && (
        <>
          <div
            id="community-members"
            className={
              drawer === 'members'
                ? `${styles.membersDrawer} ${styles.drawerOpen}`
                : styles.membersDrawer
            }
            onClick={closeOnLink}
          >
            <button
              type="button"
              className={`${styles.collapseButton} ${styles.collapseRight}`}
              onClick={() => togglePanel('members')}
              aria-label="Hide members"
              aria-controls="community-members"
              aria-expanded="true"
            >
              ›
            </button>
            <MembersPanel
              key={communityId}
              communityId={communityId}
              role={community?.role ?? 'member'}
            />
          </div>

          {hidden.members && (
            <button
              type="button"
              className={`${styles.rail} ${styles.railRight}`}
              onClick={() => togglePanel('members')}
              aria-label="Show members"
              aria-controls="community-members"
              aria-expanded="false"
            >
              <span className={styles.railChevron} aria-hidden="true">
                ‹
              </span>
              <span className={styles.railLabel}>Members</span>
            </button>
          )}
        </>
      )}
    </div>
  )
}