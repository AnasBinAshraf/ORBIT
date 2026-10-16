import { api } from './api'
import type { Channel, CreateChannelPayload } from '../types/channel'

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

export async function deleteChannel(
  communityId: string,
  channelId: string,
): Promise<void> {
  await api.delete(`/communities/${communityId}/channels/${channelId}`)
}

export async function markChannelRead(communityId: string, channelId: string): Promise<void> {
  await api.post(`/communities/${communityId}/channels/${channelId}/read`)
}