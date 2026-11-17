import { create } from 'zustand'
import * as projectService from '../services/project.service'
import { getApiError } from '../utils/getApiError'
import type { Project, ProjectChanges, ProjectInput, ProjectScope } from '../types/project'

interface ProjectState {
  communityId: string
  teamId: string | null
  projects: Project[]
  isLoading: boolean
  error: string
  fetchProjects: (scope: ProjectScope) => Promise<void>
  createProject: (scope: ProjectScope, payload: ProjectInput) => Promise<Project>
  updateProject: (
    scope: ProjectScope,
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

function isSameScope(
  state: { communityId: string; teamId: string | null },
  scope: ProjectScope,
) {
  return state.communityId === scope.communityId && state.teamId === (scope.teamId ?? null)
}

export const useProjectStore = create<ProjectState>()((set, get) => ({
  communityId: '',
  teamId: null,
  projects: [],
  isLoading: false,
  error: '',

  async fetchProjects(scope) {
    set((state) => ({
      communityId: scope.communityId,
      teamId: scope.teamId ?? null,
      projects: isSameScope(state, scope) ? state.projects : [],
      isLoading: true,
      error: '',
    }))

    try {
      const [active, archived] = await Promise.all([
        projectService.getProjects(scope, 'active'),
        projectService.getProjects(scope, 'archived'),
      ])

      if (!isSameScope(get(), scope)) return
      set({ projects: [...active, ...archived], isLoading: false })
    } catch (error) {
      if (!isSameScope(get(), scope)) return
      set({ error: getApiError(error).message, isLoading: false })
    }
  },

  async createProject(scope, payload) {
    const project = await projectService.createProject(scope, payload)

    get().receiveProject(project)

    return project
  },

  async updateProject(scope, projectId, changes) {
    const project = await projectService.updateProject(scope, projectId, changes)

    get().receiveProject(project)

    return project
  },

  receiveProject(project) {
    set((state) =>
      project.community === state.communityId && (project.team ?? null) === state.teamId
        ? { projects: upsert(state.projects, project) }
        : state,
    )
  },

  reset() {
    set({ communityId: '', teamId: null, projects: [], isLoading: false, error: '' })
  },
}))