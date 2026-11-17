import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useProjectStore } from '../store/project.store'
import { useTaskStore } from '../store/task.store'
import type { Project, ProjectScope, Task } from '../types/project'

interface ScopedEvent {
  communityId: string
  teamId?: string | null
}

interface ProjectEvent extends ScopedEvent {
  project: Project
}

interface TaskEvent extends ScopedEvent {
  task: Task
}

interface TaskDeletedEvent extends ScopedEvent {
  projectId: string
  taskId: string
}

export function useProjectRealtime({ communityId, teamId }: ProjectScope) {
  useEffect(() => {
    const scope = { communityId, teamId }
    const activeTeamId = teamId ?? null

    function inScope(event: ScopedEvent) {
      return event.communityId === communityId && (event.teamId ?? null) === activeTeamId
    }

    function handleProject(event: ProjectEvent) {
      if (!inScope(event)) return

      useProjectStore.getState().receiveProject(event.project)
    }

    function handleTask(event: TaskEvent) {
      if (!inScope(event)) return

      useTaskStore.getState().receiveTask(event.task)
    }

    function handleTaskDeleted(event: TaskDeletedEvent) {
      if (!inScope(event)) return

      useTaskStore.getState().removeTask(event.projectId, event.taskId)
    }

    function handleConnect() {
      useProjectStore.getState().fetchProjects(scope)

      const tasks = useTaskStore.getState()
      if (tasks.communityId === communityId && tasks.teamId === activeTeamId && tasks.projectId) {
        tasks.fetchTasks(scope, tasks.projectId)
      }
    }

    socket.on('project:created', handleProject)
    socket.on('project:updated', handleProject)
    socket.on('task:created', handleTask)
    socket.on('task:updated', handleTask)
    socket.on('task:deleted', handleTaskDeleted)
    socket.on('connect', handleConnect)

    return () => {
      socket.off('project:created', handleProject)
      socket.off('project:updated', handleProject)
      socket.off('task:created', handleTask)
      socket.off('task:updated', handleTask)
      socket.off('task:deleted', handleTaskDeleted)
      socket.off('connect', handleConnect)
    }
  }, [communityId, teamId])
}