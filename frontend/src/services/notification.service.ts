import { api } from './api'
import type { AppNotification, NotificationPage } from '../types/notification'

export async function getNotifications(before?: string): Promise<NotificationPage> {
  const { data } = await api.get<NotificationPage>('/notifications', { params: { before } })
  return data
}

export async function getUnreadCount(): Promise<number> {
  const { data } = await api.get<{ count: number }>('/notifications/unread-count')
  return data.count
}

export async function markNotificationRead(notificationId: string): Promise<AppNotification> {
  const { data } = await api.patch<{ notification: AppNotification }>(
    `/notifications/${notificationId}/read`,
  )
  return data.notification
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.patch('/notifications/read-all')
}