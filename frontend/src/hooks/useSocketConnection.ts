import { useEffect } from 'react'
import { connectSocket, disconnectSocket } from '../services/socket'
import { useAuthStore } from '../store/auth.store'

export function useSocketConnection() {
  const token = useAuthStore((s) => s.token)

  useEffect(() => {
    if (!token) return

    connectSocket(token)
    return () => disconnectSocket()
  }, [token])
}