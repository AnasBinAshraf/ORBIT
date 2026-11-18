import type { AppNotification } from '../types/notification'

export interface NotificationView {
  text: string
  context: string
  link: string | null
  detail?: string
}

export function describeNotification(notification: AppNotification): NotificationView {
  const { type, community, channel, conversation, role, reason, subject, project, team, message } =
    notification
  const communityName = community?.name ?? 'a deleted community'
  const communityLink = community ? `/communities/${community._id}` : null
  const context = community?.name ?? 'Unavailable'
  const pollLink =
    community && channel
      ? `/communities/${community._id}/channels/${channel._id}${message ? `?message=${message}` : ''}`
      : null

  switch (type) {
    case 'mention':
      return {
        text: `mentioned you in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: community && channel ? `/communities/${community._id}/channels/${channel._id}` : null,
      }
    case 'reply':
      return {
        text: `replied to you in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: pollLink,
      }
    case 'everyone':
      return {
        text: `mentioned everyone in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: pollLink,
      }
    case 'dm_request':
      return {
        text: 'sent you a message request',
        context: 'Message request',
        link: conversation ? `/dms/${conversation}` : null,
      }
    case 'join_request':
      return { text: `wants to join ${communityName}`, context, link: communityLink }
    case 'join_approved':
      return {
        text: `approved your request to join ${communityName}`,
        context,
        link: communityLink,
      }
    case 'join_rejected':
      return {
        text: `declined your request to join ${communityName}`,
        context,
        link: null,
      }
    case 'banned':
      return {
        text: `banned you from ${communityName}`,
        context,
        link: null,
        detail: reason ? `Reason: ${reason}` : undefined,
      }
    case 'unbanned':
      return { text: `unbanned you from ${communityName}`, context, link: null }
    case 'kicked':
      return { text: `removed you from ${communityName}`, context, link: null }
    case 'role_changed':
      return {
        text: `changed your role to ${role ?? 'member'} in ${communityName}`,
        context,
        link: communityLink,
      }
    case 'ownership_transferred':
      return {
        text: `made you the owner of ${communityName}`,
        context,
        link: communityLink,
      }
    case 'task_done':
      return {
        text: `finished a task in ${communityName}`,
        context,
        link:
          community && project
            ? `/communities/${community._id}${team ? `/teams/${team}` : ''}/projects/${project}`
            : communityLink,
        detail: subject ? `Task: ${subject}` : undefined,
      }
    case 'poll_created':
      return {
        text: `posted a poll in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: pollLink,
        detail: subject ?? undefined,
      }
    case 'poll_closed':
      return {
        text: `closed a poll in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: pollLink,
        detail: subject ?? undefined,
      }

          case 'schedule_created':
      return {
        text: `asked for a good time in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: pollLink,
        detail: subject ?? undefined,
      }
    case 'schedule_fixed':
      return {
        text: `fixed a time in ${channel ? `#${channel.name}` : 'a deleted channel'}`,
        context,
        link: pollLink,
        detail: subject ?? undefined,
      }
      
    default:
      return { text: 'sent you a notification', context, link: communityLink }
  }
}