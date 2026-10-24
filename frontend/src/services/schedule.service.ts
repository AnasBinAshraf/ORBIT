import { api } from './api'
import type { CreateSchedulePayload, Message, Schedule } from '../types/message'

function schedulesPath(basePath: string) {
  return basePath.replace(/\/messages$/, '/schedules')
}

export async function createSchedule(
  basePath: string,
  payload: CreateSchedulePayload,
): Promise<Message> {
  const { data } = await api.post<{ message: Message }>(schedulesPath(basePath), payload)
  return data.message
}

export async function saveAvailability(
  basePath: string,
  messageId: string,
  cells: number[],
): Promise<Schedule> {
  const { data } = await api.put<{ schedule: Schedule }>(
    `${schedulesPath(basePath)}/${messageId}/availability`,
    { cells },
  )
  return data.schedule
}

export async function fixSchedule(
  basePath: string,
  messageId: string,
  start: string,
): Promise<Schedule> {
  const { data } = await api.post<{ schedule: Schedule }>(
    `${schedulesPath(basePath)}/${messageId}/fix`,
    { start },
  )
  return data.schedule
}