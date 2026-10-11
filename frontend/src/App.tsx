import { useEffect } from 'react'
import AppRoutes from './routes/AppRoutes'
import { useAuthStore } from './store/auth.store'
import { useSocketConnection } from './hooks/useSocketConnection'

export default function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth)
  useSocketConnection()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return <AppRoutes />
}