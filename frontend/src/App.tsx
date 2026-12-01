import { useEffect } from 'react'
import AppRoutes from './routes/AppRoutes'
import VoiceControls from './components/VoiceControls'
import ConfirmDialog from './components/ConfirmDialog'
import CosmicBackground from './components/CosmicBackground'
import { useAuthStore } from './store/auth.store'
import { useSocketConnection } from './hooks/useSocketConnection'
import { useUserRealtime } from './hooks/useUserRealtime'
import { useNotificationRealtime } from './hooks/useNotificationRealtime'
import { useVoiceRealtime } from './hooks/useVoiceRealtime'

export default function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth)
  useSocketConnection()
  useUserRealtime()
  useNotificationRealtime()
  useVoiceRealtime()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return (
    <>
      <CosmicBackground />
      <AppRoutes />
      <VoiceControls />
      <ConfirmDialog />
    </>
  )
}