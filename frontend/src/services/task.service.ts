import { api } from './api'
import type { Task, TaskInput, TaskStatus } from '../types/project'

function basePath(communityId: string, projectId: string) {
  return `/communities/${communityId}/projects/${projectId}/tasks`
}

export async function getTasks(communityId: string, projectId: string): Promise<Task[]> {
  const { data } = await api.get<{ tasks: Task[] }>(basePath(communityId, projectId))
  return data.tasks
}

export async function createTask(
  communityId: string,
  projectId: string,
  payload: TaskInput,
): Promise<Task> {
  const { data } = await api.post<{ task: Task }>(basePath(communityId, projectId), payload)
  return data.task
}

export async function updateTask(
  communityId: string,
  projectId: string,
  taskId: string,
  changes: Partial<TaskInput>,
): Promise<Task> {
  const { data } = await api.patch<{ task: Task }>(
    `${basePath(communityId, projectId)}/${taskId}`,
    changes,
  )
  return data.task
}

export async function deleteTask(
  communityId: string,
  projectId: string,
  taskId: string,
): Promise<void> {
  await api.delete(`${basePath(communityId, projectId)}/${taskId}`)
}

export async function changeTaskStatus(
  communityId: string,
  projectId: string,
  taskId: string,
  status: TaskStatus,
): Promise<Task> {
  const { data } = await api.patch<{ task: Task }>(
    `${basePath(communityId, projectId)}/${taskId}/status`,
    { status },
  )
  return data.task
}

export async function claimTask(
  communityId: string,
  projectId: string,
  taskId: string,
): Promise<Task> {
  const { data } = await api.post<{ task: Task }>(
    `${basePath(communityId, projectId)}/${taskId}/claim`,
  )
  return data.task
}