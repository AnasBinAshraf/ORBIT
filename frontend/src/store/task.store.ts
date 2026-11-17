import { create } from 'zustand'
import * as taskService from '../services/task.service'
import { getApiError } from '../utils/getApiError'
import type { ProjectScope, Task, TaskInput, TaskStatus } from '../types/project'

interface TaskState {
  communityId: string
  teamId: string | null
  projectId: string
  tasks: Task[]
  isLoading: boolean
  error: string
  fetchTasks: (scope: ProjectScope, projectId: string) => Promise<void>
  createTask: (scope: ProjectScope, projectId: string, payload: TaskInput) => Promise<void>
  updateTask: (
    scope: ProjectScope,
    projectId: string,
    taskId: string,
    changes: Partial<TaskInput>,
  ) => Promise<void>
  deleteTask: (scope: ProjectScope, projectId: string, taskId: string) => Promise<void>
  moveTask: (
    scope: ProjectScope,
    projectId: string,
    taskId: string,
    status: TaskStatus,
  ) => Promise<void>
  claimTask: (scope: ProjectScope, projectId: string, taskId: string) => Promise<void>
  receiveTask: (task: Task) => void
  removeTask: (projectId: string, taskId: string) => void
  reset: () => void
}

function upsert(list: Task[], task: Task) {
  return list.some((t) => t._id === task._id)
    ? list.map((t) => (t._id === task._id ? task : t))
    : [...list, task]
}

export const useTaskStore = create<TaskState>()((set, get) => ({
  communityId: '',
  teamId: null,
  projectId: '',
  tasks: [],
  isLoading: false,
  error: '',

  async fetchTasks(scope, projectId) {
    set((state) => ({
      communityId: scope.communityId,
      teamId: scope.teamId ?? null,
      projectId,
      tasks: state.projectId === projectId ? state.tasks : [],
      isLoading: true,
      error: '',
    }))

    try {
      const tasks = await taskService.getTasks(scope, projectId)

      if (get().projectId !== projectId) return
      set({ tasks, isLoading: false })
    } catch (error) {
      if (get().projectId !== projectId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async createTask(scope, projectId, payload) {
    get().receiveTask(await taskService.createTask(scope, projectId, payload))
  },

  async updateTask(scope, projectId, taskId, changes) {
    get().receiveTask(await taskService.updateTask(scope, projectId, taskId, changes))
  },

  async deleteTask(scope, projectId, taskId) {
    await taskService.deleteTask(scope, projectId, taskId)
    get().removeTask(projectId, taskId)
  },

  async moveTask(scope, projectId, taskId, status) {
    get().receiveTask(await taskService.changeTaskStatus(scope, projectId, taskId, status))
  },

  async claimTask(scope, projectId, taskId) {
    get().receiveTask(await taskService.claimTask(scope, projectId, taskId))
  },

  receiveTask(task) {
    set((state) =>
      task.project === state.projectId ? { tasks: upsert(state.tasks, task) } : state,
    )
  },

  removeTask(projectId, taskId) {
    set((state) =>
      projectId === state.projectId
        ? { tasks: state.tasks.filter((t) => t._id !== taskId) }
        : state,
    )
  },

  reset() {
    set({ communityId: '', teamId: null, projectId: '', tasks: [], isLoading: false, error: '' })
  },
}))