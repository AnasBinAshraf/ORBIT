import { create } from 'zustand'
import * as taskService from '../services/task.service'
import { getApiError } from '../utils/getApiError'
import type { Task, TaskInput, TaskStatus } from '../types/project'

interface TaskState {
  communityId: string
  projectId: string
  tasks: Task[]
  isLoading: boolean
  error: string
  fetchTasks: (communityId: string, projectId: string) => Promise<void>
  createTask: (communityId: string, projectId: string, payload: TaskInput) => Promise<void>
  updateTask: (
    communityId: string,
    projectId: string,
    taskId: string,
    changes: Partial<TaskInput>,
  ) => Promise<void>
  deleteTask: (communityId: string, projectId: string, taskId: string) => Promise<void>
  moveTask: (
    communityId: string,
    projectId: string,
    taskId: string,
    status: TaskStatus,
  ) => Promise<void>
  claimTask: (communityId: string, projectId: string, taskId: string) => Promise<void>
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
  projectId: '',
  tasks: [],
  isLoading: false,
  error: '',

  async fetchTasks(communityId, projectId) {
    set((state) => ({
      communityId,
      projectId,
      tasks: state.projectId === projectId ? state.tasks : [],
      isLoading: true,
      error: '',
    }))

    try {
      const tasks = await taskService.getTasks(communityId, projectId)

      if (get().projectId !== projectId) return
      set({ tasks, isLoading: false })
    } catch (error) {
      if (get().projectId !== projectId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async createTask(communityId, projectId, payload) {
    get().receiveTask(await taskService.createTask(communityId, projectId, payload))
  },

  async updateTask(communityId, projectId, taskId, changes) {
    get().receiveTask(await taskService.updateTask(communityId, projectId, taskId, changes))
  },

  async deleteTask(communityId, projectId, taskId) {
    await taskService.deleteTask(communityId, projectId, taskId)
    get().removeTask(projectId, taskId)
  },

  async moveTask(communityId, projectId, taskId, status) {
    get().receiveTask(await taskService.changeTaskStatus(communityId, projectId, taskId, status))
  },

  async claimTask(communityId, projectId, taskId) {
    get().receiveTask(await taskService.claimTask(communityId, projectId, taskId))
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
    set({ communityId: '', projectId: '', tasks: [], isLoading: false, error: '' })
  },
}))