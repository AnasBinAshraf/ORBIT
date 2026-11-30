import { useEffect } from 'react'
import { connectSocket, disconnectSocket } from '../services/socket'
import { useAuthStore } from '../store/auth.store'

export function useSocketConnection() {
  const isLoggedIn = useAuthStore((s) => Boolean(s.token))

  useEffect(() => {
    if (!isLoggedIn) return

    const token = useAuthStore.getState().token
    if (!token) return

    connectSocket(token)
    return () => disconnectSocket()
  }, [isLoggedIn])
}