import { create } from 'zustand'
import * as notificationService from '../services/notification.service'
import { getApiError } from '../utils/getApiError'
import { UNREAD_CAP } from '../utils/unread'
import type { AppNotification } from '../types/notification'

interface NotificationState {
  notifications: AppNotification[]
  unreadCount: number
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean
  error: string
  fetchNotifications: () => Promise<void>
  fetchMore: () => Promise<void>
  receiveNotification: (notification: AppNotification) => void
  updateNotification: (notification: AppNotification) => void
  removeNotification: (notificationId: string) => void
  markRead: (notificationId: string) => Promise<void>
  markAllRead: () => Promise<void>
  reset: () => void
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  unreadCount: 0,
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  error: '',

  async fetchNotifications() {
    set({ isLoading: true, error: '' })

    try {
      const [page, unreadCount] = await Promise.all([
        notificationService.getNotifications(),
        notificationService.getUnreadCount(),
      ])
      set({
        notifications: page.notifications,
        hasMore: page.hasMore,
        unreadCount,
        isLoading: false,
      })
    } catch (error) {
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async fetchMore() {
    const { notifications, hasMore, isLoadingMore } = get()
    if (!hasMore || isLoadingMore || notifications.length === 0) return

    set({ isLoadingMore: true })

    try {
      const cursor = notifications[notifications.length - 1]._id
      const page = await notificationService.getNotifications(cursor)

      set((state) => {
        const known = new Set(state.notifications.map((n) => n._id))
        const fresh = page.notifications.filter((n) => !known.has(n._id))
        return {
          notifications: [...state.notifications, ...fresh],
          hasMore: page.hasMore,
          isLoadingMore: false,
        }
      })
    } catch (error) {
      set({ error: getApiError(error).message, isLoadingMore: false })
    }
  },

  receiveNotification(notification) {
    set((state) =>
      state.notifications.some((n) => n._id === notification._id)
        ? state
        : {
            notifications: [notification, ...state.notifications],
            unreadCount: Math.min(state.unreadCount + 1, UNREAD_CAP + 1),
          },
    )
  },

  updateNotification(notification) {
    const existing = get().notifications.find((n) => n._id === notification._id)

    set((state) => ({
      notifications: state.notifications.map((n) =>
        n._id === notification._id ? notification : n,
      ),
      unreadCount:
        existing && !existing.readAt && notification.readAt
          ? Math.max(state.unreadCount - 1, 0)
          : state.unreadCount,
    }))

    if (!existing) {
      notificationService
        .getUnreadCount()
        .then((unreadCount) => set({ unreadCount }))
        .catch(() => {})
    }
  },

  removeNotification(notificationId) {
    const existing = get().notifications.find((n) => n._id === notificationId)

    set((state) => ({
      notifications: state.notifications.filter((n) => n._id !== notificationId),
      unreadCount:
        existing && !existing.readAt ? Math.max(state.unreadCount - 1, 0) : state.unreadCount,
    }))

    if (!existing) {
      notificationService
        .getUnreadCount()
        .then((unreadCount) => set({ unreadCount }))
        .catch(() => {})
    }
  },

  async markRead(notificationId) {
    const target = get().notifications.find((n) => n._id === notificationId)
    if (!target || target.readAt) return

    set((state) => ({
      notifications: state.notifications.map((n) =>
        n._id === notificationId ? { ...n, readAt: new Date().toISOString() } : n,
      ),
      unreadCount: Math.max(state.unreadCount - 1, 0),
    }))

    try {
      await notificationService.markNotificationRead(notificationId)
    } catch {
      get().fetchNotifications()
    }
  },

  async markAllRead() {
    if (get().unreadCount === 0) return

    const readAt = new Date().toISOString()
    set((state) => ({
      notifications: state.notifications.map((n) => (n.readAt ? n : { ...n, readAt })),
      unreadCount: 0,
    }))

    try {
      await notificationService.markAllNotificationsRead()
    } catch {
      get().fetchNotifications()
    }
  },

  reset() {
    set({
      notifications: [],
      unreadCount: 0,
      hasMore: false,
      isLoading: false,
      isLoadingMore: false,
      error: '',
    })
  },
}))