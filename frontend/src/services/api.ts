import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL

if (!baseURL) {
  throw new Error('VITE_API_URL is not set. Copy frontend/.env.example to frontend/.env')
}

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})