import { useEffect } from 'react'
import AppRoutes from './routes/AppRoutes'
import { useAuthStore } from './store/auth.store'
import { useSocketConnection } from './hooks/useSocketConnection'
import { useUserRealtime } from './hooks/useUserRealtime'
import { useNotificationRealtime } from './hooks/useNotificationRealtime'

export default function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth)
  useSocketConnection()
  useUserRealtime()
  useNotificationRealtime()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return <AppRoutes />
}