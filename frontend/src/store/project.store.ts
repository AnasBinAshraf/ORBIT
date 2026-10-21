import { create } from 'zustand'
import * as projectService from '../services/project.service'
import { getApiError } from '../utils/getApiError'
import type { Project, ProjectChanges, ProjectInput } from '../types/project'

interface ProjectState {
  communityId: string
  projects: Project[]
  isLoading: boolean
  error: string
  fetchProjects: (communityId: string) => Promise<void>
  createProject: (communityId: string, payload: ProjectInput) => Promise<Project>
  updateProject: (
    communityId: string,
    projectId: string,
    changes: ProjectChanges,
  ) => Promise<Project>
  receiveProject: (project: Project) => void
  reset: () => void
}

function upsert(list: Project[], project: Project) {
  return list.some((p) => p._id === project._id)
    ? list.map((p) => (p._id === project._id ? project : p))
    : [project, ...list]
}

export const useProjectStore = create<ProjectState>()((set, get) => ({
  communityId: '',
  projects: [],
  isLoading: false,
  error: '',

  async fetchProjects(communityId) {
    set((state) => ({
      communityId,
      projects: state.communityId === communityId ? state.projects : [],
      isLoading: true,
      error: '',
    }))

    try {
      const [active, archived] = await Promise.all([
        projectService.getProjects(communityId, 'active'),
        projectService.getProjects(communityId, 'archived'),
      ])

      if (get().communityId !== communityId) return
      set({ projects: [...active, ...archived], isLoading: false })
    } catch (error) {
      if (get().communityId !== communityId) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async createProject(communityId, payload) {
    const project = await projectService.createProject(communityId, payload)

    get().receiveProject(project)

    return project
  },

  async updateProject(communityId, projectId, changes) {
    const project = await projectService.updateProject(communityId, projectId, changes)

    get().receiveProject(project)

    return project
  },

  receiveProject(project) {
    set((state) =>
      project.community === state.communityId
        ? { projects: upsert(state.projects, project) }
        : state,
    )
  },

  reset() {
    set({ communityId: '', projects: [], isLoading: false, error: '' })
  },
}))