import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useChannelRealtime } from '../hooks/useChannelRealtime'
import { useTypingEmitter } from '../hooks/useTypingEmitter'
import { channelScope } from '../services/message.service'
import { useCommunityStore } from '../store/community.store'
import { useMessageStore } from '../store/message.store'
import { useChannelStore } from '../store/channel.store'
import { useTeamStore } from '../store/team.store'
import { canManagePolls } from '../utils/teamPermissions'
import Button from './Button'
import CreatePollForm from './CreatePollForm'
import CreateScheduleForm from './CreateScheduleForm'
import MessageComposer from './MessageComposer'
import MessageList from './MessageList'
import SearchPanel from './SearchPanel'
import SelectionBar from './SelectionBar'
import TypingIndicator from './TypingIndicator'
import { useChannelRead } from '../hooks/useChannelRead'
import styles from '../styles/components/ChannelChat.module.css'

interface ChannelChatProps {
  communityId: string
  channelId: string
  channelName: string
}

export default function ChannelChat({ communityId, channelId, channelName }: ChannelChatProps) {
  const fetchMessages = useMessageStore((s) => s.fetchMessages)
  const fetchAround = useMessageStore((s) => s.fetchAround)
  const hasNewer = useMessageStore((s) => s.hasNewer)
  const role = useCommunityStore((s) => s.communities.find((c) => c._id === communityId)?.role)

  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const targetId = searchParams.get('message')

  const scope = useMemo(() => channelScope(communityId, channelId), [communityId, channelId])
  const typing = useTypingEmitter('channel', channelId)
  const isStaff = role === 'owner' || role === 'admin' || role === 'moderator'
  const teamId = useChannelStore((s) => s.channels.find((c) => c._id === channelId)?.team ?? null)
  const teamRole = useTeamStore((s) =>
    teamId ? (s.teams.find((t) => t._id === teamId)?.myRole ?? null) : null,
  )
  const mayManagePolls = canManagePolls(role, teamRole)
  const announcementOnly = useChannelStore(
    (s) => s.channels.find((c) => c._id === channelId)?.announcementOnly ?? false,
  )
  const canPost = !announcementOnly || role === 'owner' || role === 'admin'
  const [pollFor, setPollFor] = useState<string | null>(null)
  const [scheduleFor, setScheduleFor] = useState<string | null>(null)

  // A search result links here with ?message=<id>: open the history around it.
  // location.key changes on every navigation, so picking the same result again jumps again.
  useEffect(() => {
    if (targetId) fetchAround(scope, targetId)
    else fetchMessages(scope)
  }, [scope, targetId, location.key, fetchMessages, fetchAround])

  useChannelRealtime(communityId, channelId)

  useChannelRead(communityId, channelId)

  function jumpToLatest() {
    if (targetId) setSearchParams({}, { replace: true })
    else fetchMessages(scope)
  }

  return (
    <section className={styles.chat}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.hash}>#</span>
          {channelName}
        </h2>
        <SearchPanel communityId={communityId} channelId={channelId} channelName={channelName} />
      </header>

      <MessageList
        scope={scope}
        isStaff={isStaff}
        canManagePolls={mayManagePolls}
        communityId={communityId}
        emptyText={`No messages yet. Start the conversation in #${channelName}.`}
      />

      {hasNewer && (
        <div className={styles.historyBar} role="status">
          <span>You are viewing older messages.</span>
          <Button type="button" variant="ghost" onClick={jumpToLatest}>
            Jump to latest
          </Button>
        </div>
      )}

      <TypingIndicator scopeId={channelId} />
      <SelectionBar scope={scope} isStaff={isStaff} canManagePolls={mayManagePolls} />
      {(pollFor === channelId || scheduleFor === channelId) && (
        <div className={styles.formDock}>
          {pollFor === channelId && <CreatePollForm scope={scope} onClose={() => setPollFor(null)} />}

          {scheduleFor === channelId && (
            <CreateScheduleForm scope={scope} onClose={() => setScheduleFor(null)} />
          )}
        </div>
      )}

            {canPost ? (
        <MessageComposer
          scope={scope}
          placeholder={`Message #${channelName}`}
          communityId={communityId}
          onCreatePoll={
            mayManagePolls
              ? () => {
                  setScheduleFor(null)
                  setPollFor(channelId)
                }
              : undefined
          }
          onCreateSchedule={
            mayManagePolls
              ? () => {
                  setPollFor(null)
                  setScheduleFor(channelId)
                }
              : undefined
          }
          typing={typing}
        />
      ) : (
        <p className={styles.notice} role="status">
          Only admins can post in this channel.
        </p>
      )}
    </section>
  )
}