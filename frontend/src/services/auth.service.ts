import { api } from './api'
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from '../types/auth'

export async function register(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', payload)
  return data
}

export async function login(
  payload: LoginPayload,
): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', payload)
  return data
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<{ success: boolean; user: User }>('/auth/me')
  return data.user
}