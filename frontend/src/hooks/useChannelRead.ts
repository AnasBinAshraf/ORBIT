import { useEffect } from 'react'
import { useChannelStore } from '../store/channel.store'

// While a channel is open it counts as read, so its badge stays clear.
// Leaving marks it read once more, so messages that arrived meanwhile don't turn into a badge.
export function useChannelRead(communityId: string, channelId: string) {
  useEffect(() => {
    const { setActiveChannel, markRead } = useChannelStore.getState()

    setActiveChannel(channelId)
    markRead(communityId, channelId)

    return () => {
      markRead(communityId, channelId)
      setActiveChannel(null)
    }
  }, [communityId, channelId])
}