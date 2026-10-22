import { Link } from 'react-router-dom'
import UnreadBadge from './UnreadBadge'
import { useChannelStore } from '../store/channel.store'
import { useTeamStore } from '../store/team.store'
import { useVoiceStore } from '../store/voice.store'
import type { Channel } from '../types/channel'
import styles from '../styles/CommunityPage.module.css'

interface TeamSectionsProps {
  communityId: string
  activeChannelId: string | undefined
  onJoinVoice: (channel: Channel) => void
}

export default function TeamSections({
  communityId,
  activeChannelId,
  onJoinVoice,
}: TeamSectionsProps) {
  const teams = useTeamStore((s) => s.teams)
  const channels = useChannelStore((s) => s.channels)
  const voiceParticipants = useVoiceStore((s) => s.participants)
  const activeVoiceChannelId = useVoiceStore((s) => s.activeChannelId)
  const speaking = useVoiceStore((s) => s.speaking)

  if (teams.length === 0) return null

  return (
    <>
      {teams.map((team) => {
        const teamChannels = channels.filter((channel) => channel.team === team._id)

        return (
          <section key={team._id}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionLabel}>{team.name}</h2>
            </div>

            <ul className={styles.channelList}>
              {teamChannels.map((channel) => {
                if (channel.type === 'voice') {
                  const people = voiceParticipants[channel._id] ?? []

                  return (
                    <li key={channel._id}>
                      <div className={styles.channel}>
                        <button
                          type="button"
                          className={`${styles.channelLink} ${styles.voiceButton}`}
                          onClick={() => onJoinVoice(channel)}
                          disabled={activeVoiceChannelId === channel._id}
                        >
                          <span className={styles.hash} aria-hidden="true">
                            🔊
                          </span>
                          {channel.name}
                        </button>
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
                }

                const isActive = channel._id === activeChannelId

                return (
                  <li
                    key={channel._id}
                    className={
                      isActive ? `${styles.channel} ${styles.activeChannel}` : styles.channel
                    }
                  >
                    <Link
                      to={`/communities/${communityId}/channels/${channel._id}`}
                      className={styles.channelLink}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <span className={styles.hash}>#</span>
                      {channel.name}
                      <UnreadBadge count={isActive ? 0 : channel.unreadCount} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}