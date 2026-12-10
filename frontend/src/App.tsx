import { Suspense, lazy, useEffect } from 'react'
import AppRoutes from './routes/AppRoutes'
import CallPrompts from './components/CallPrompts'
import PushPromptCard from './components/PushPromptCard'
import ConfirmDialog from './components/ConfirmDialog'
import CosmicBackground from './components/CosmicBackground'
import { useAuthStore } from './store/auth.store'
import { useVoiceStore } from './store/voice.store'
import { useSocketConnection } from './hooks/useSocketConnection'
import { useUserRealtime } from './hooks/useUserRealtime'
import { useNotificationRealtime } from './hooks/useNotificationRealtime'
import { useVoiceRealtime } from './hooks/useVoiceRealtime'
import { usePushSync } from './hooks/usePushSync'
const VoiceControls = lazy(() => import('./components/VoiceControls'))

export default function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth)
  const voiceActive = useVoiceStore((state) => state.status !== 'idle' || state.error !== '')
  useSocketConnection()
  useUserRealtime()
  useNotificationRealtime()
  useVoiceRealtime()
  usePushSync()
  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return (
    <>
      <CosmicBackground />
      <AppRoutes />
      {voiceActive && (
        <Suspense fallback={null}>
          <VoiceControls />
        </Suspense>
      )}
      {/* Rings can arrive while no voice call exists, so this is always mounted. */}
      <CallPrompts />
      <ConfirmDialog />
      <PushPromptCard />
    </>
  )
}