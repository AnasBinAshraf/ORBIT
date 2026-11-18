import { useEffect } from 'react'
import { useChannelStore } from '../store/channel.store'
import { useMessageStore } from '../store/message.store'

// While a channel is open it counts as read, so its badge stays clear.
// Leaving marks it read once more, so messages that arrived meanwhile don't turn into a badge.
// A message only counts as seen while the newest message is on screen and the tab is visible.
export function useChannelRead(communityId: string, channelId: string) {
  const newestId = useMessageStore((s) =>
    s.scopeId === channelId && !s.hasNewer ? (s.messages[s.messages.length - 1]?._id ?? null) : null,
  )

  useEffect(() => {
    const { setActiveChannel, markRead } = useChannelStore.getState()

    setActiveChannel(channelId)
    markRead(communityId, channelId)

    return () => {
      markRead(communityId, channelId)
      setActiveChannel(null)
    }
  }, [communityId, channelId])

  useEffect(() => {
    if (!newestId) return

    function markSeen() {
      if (document.visibilityState === 'visible') {
        useChannelStore.getState().markRead(communityId, channelId, true)
      }
    }

    markSeen()
    document.addEventListener('visibilitychange', markSeen)
    return () => document.removeEventListener('visibilitychange', markSeen)
  }, [communityId, channelId, newestId])
}