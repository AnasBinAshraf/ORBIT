import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useNotificationStore } from '../store/notification.store'
import type { AppNotification } from '../types/notification'

export function useNotificationRealtime() {
  useEffect(() => {
    function handleNew({ notification }: { notification: AppNotification }) {
      useNotificationStore.getState().receiveNotification(notification)
    }

    function handleRemoved({ notificationId }: { notificationId: string }) {
      useNotificationStore.getState().removeNotification(notificationId)
    }

    // Runs on first connect and on every reconnect, so we never miss what happened offline.
    function handleConnect() {
      useNotificationStore.getState().fetchNotifications()
    }

    socket.on('notification:new', handleNew)
    socket.on('notification:removed', handleRemoved)
    socket.on('connect', handleConnect)

    return () => {
      socket.off('notification:new', handleNew)
      socket.off('notification:removed', handleRemoved)
      socket.off('connect', handleConnect)
    }
  }, [])
}