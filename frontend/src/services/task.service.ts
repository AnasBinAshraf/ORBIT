import { api } from './api'
import { getProjectsPath } from '../utils/projectPaths'
import type { ProjectScope, Task, TaskInput, TaskStatus } from '../types/project'

function basePath(scope: ProjectScope, projectId: string) {
  return `${getProjectsPath(scope)}/${projectId}/tasks`
}

export async function getTasks(scope: ProjectScope, projectId: string): Promise<Task[]> {
  const { data } = await api.get<{ tasks: Task[] }>(basePath(scope, projectId))
  return data.tasks
}

export async function createTask(
  scope: ProjectScope,
  projectId: string,
  payload: TaskInput,
): Promise<Task> {
  const { data } = await api.post<{ task: Task }>(basePath(scope, projectId), payload)
  return data.task
}

export async function updateTask(
  scope: ProjectScope,
  projectId: string,
  taskId: string,
  changes: Partial<TaskInput>,
): Promise<Task> {
  const { data } = await api.patch<{ task: Task }>(
    `${basePath(scope, projectId)}/${taskId}`,
    changes,
  )
  return data.task
}

export async function deleteTask(
  scope: ProjectScope,
  projectId: string,
  taskId: string,
): Promise<void> {
  await api.delete(`${basePath(scope, projectId)}/${taskId}`)
}

export async function changeTaskStatus(
  scope: ProjectScope,
  projectId: string,
  taskId: string,
  status: TaskStatus,
): Promise<Task> {
  const { data } = await api.patch<{ task: Task }>(
    `${basePath(scope, projectId)}/${taskId}/status`,
    { status },
  )
  return data.task
}

export async function claimTask(
  scope: ProjectScope,
  projectId: string,
  taskId: string,
): Promise<Task> {
  const { data } = await api.post<{ task: Task }>(`${basePath(scope, projectId)}/${taskId}/claim`)
  return data.task
}