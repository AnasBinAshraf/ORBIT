import { io } from 'socket.io-client'

const SOCKET_URL = new URL(import.meta.env.VITE_API_URL).origin

export const socket = io(SOCKET_URL, { autoConnect: false })

export function connectSocket(token: string) {
  socket.auth = { token }
  socket.connect()
}

export function updateSocketToken(token: string) {
  socket.auth = { token }
}

export function disconnectSocket() {
  socket.disconnect()
}