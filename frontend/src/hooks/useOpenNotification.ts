import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotificationStore } from '../store/notification.store'
import { describeNotification } from '../utils/notificationContent'
import type { AppNotification } from '../types/notification'

export function useOpenNotification() {
  const navigate = useNavigate()
  const markRead = useNotificationStore((s) => s.markRead)

  return useCallback(
    (notification: AppNotification) => {
      markRead(notification._id)

      const { link } = describeNotification(notification)
      if (link) navigate(link)
    },
    [markRead, navigate],
  )
}