import { useEffect } from 'react'
import { socket } from '../services/socket'
import { useProjectStore } from '../store/project.store'
import { useTaskStore } from '../store/task.store'
import type { Project, Task } from '../types/project'

export function useProjectRealtime(communityId: string) {
  useEffect(() => {
    function handleProject({ communityId: id, project }: { communityId: string; project: Project }) {
      if (id !== communityId) return

      useProjectStore.getState().receiveProject(project)
    }

    function handleTask({ communityId: id, task }: { communityId: string; task: Task }) {
      if (id !== communityId) return

      useTaskStore.getState().receiveTask(task)
    }

    function handleTaskDeleted({
      communityId: id,
      projectId,
      taskId,
    }: {
      communityId: string
      projectId: string
      taskId: string
    }) {
      if (id !== communityId) return

      useTaskStore.getState().removeTask(projectId, taskId)
    }

    function handleConnect() {
      useProjectStore.getState().fetchProjects(communityId)

      const tasks = useTaskStore.getState()
      if (tasks.communityId === communityId && tasks.projectId) {
        tasks.fetchTasks(communityId, tasks.projectId)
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
  }, [communityId])
}