import { api } from './api'
import type { Channel, CreateChannelPayload, SeenList } from '../types/channel'

export async function getChannels(communityId: string): Promise<Channel[]> {
  const { data } = await api.get<{ channels: Channel[] }>(
    `/communities/${communityId}/channels`,
  )
  return data.channels
}

export async function createChannel(
  communityId: string,
  payload: CreateChannelPayload,
): Promise<Channel> {
  const { data } = await api.post<{ channel: Channel }>(
    `/communities/${communityId}/channels`,
    payload,
  )
  return data.channel
}
export async function updateChannel(
  communityId: string,
  channelId: string,
  announcementOnly: boolean,
): Promise<Channel> {
  const { data } = await api.patch<{ channel: Channel }>(
    `/communities/${communityId}/channels/${channelId}`,
    { announcementOnly },
  )
  return data.channel
}
export async function deleteChannel(
  communityId: string,
  channelId: string,
): Promise<void> {
  await api.delete(`/communities/${communityId}/channels/${channelId}`)
}

export async function markChannelRead(
  communityId: string,
  channelId: string,
  seen = false,
): Promise<void> {
  await api.post(`/communities/${communityId}/channels/${channelId}/read`, { seen })
}


export async function getSeenList(
  communityId: string,
  channelId: string,
  messageId: string,
): Promise<SeenList> {
  const { data } = await api.get<SeenList>(
    `/communities/${communityId}/channels/${channelId}/messages/${messageId}/seen`,
  )
  return data
}