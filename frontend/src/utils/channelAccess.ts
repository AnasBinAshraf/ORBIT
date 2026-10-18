import type { ChannelMinRole } from '../types/channel'

export const ACCESS_OPTIONS: { value: ChannelMinRole; label: string }[] = [
  { value: 'member', label: 'Everyone' },
  { value: 'moderator', label: 'Moderators and up' },
  { value: 'admin', label: 'Admins and owner' },
]

export function accessLabel(minRole: ChannelMinRole) {
  const option = ACCESS_OPTIONS.find((item) => item.value === minRole)
  return `Visible to: ${option?.label ?? 'Everyone'}`
}