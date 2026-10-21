import type { TaskStatus } from '../types/project'

export function formatDue(dueDate: string) {
  return new Date(dueDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function isOverdue(dueDate: string, status: TaskStatus) {
  return status !== 'done' && dueDate.slice(0, 10) < new Date().toLocaleDateString('en-CA')
}