import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from './Button'
import ProjectBoard from './ProjectBoard'
import ProjectForm from './ProjectForm'
import { useProjectRealtime } from '../hooks/useProjectRealtime'
import { useCommunityStore } from '../store/community.store'
import { useProjectStore } from '../store/project.store'
import { useTeamStore } from '../store/team.store'
import { getProjectAccess } from '../utils/projectAccess'
import { getProjectsPath } from '../utils/projectPaths'
import type { ProjectStatus } from '../types/project'
import styles from '../styles/components/ProjectsView.module.css'
import boardStyles from '../styles/components/ProjectBoard.module.css'

interface ProjectsViewProps {
  communityId: string
  teamId?: string
}

export default function ProjectsView({ communityId, teamId }: ProjectsViewProps) {
  const { projectId } = useParams<{ projectId: string }>()
  const role = useCommunityStore(
    (s) => s.communities.find((c) => c._id === communityId)?.role ?? 'member',
  )
  const team = useTeamStore((s) => s.teams.find((t) => t._id === teamId))

  const projects = useProjectStore((s) => s.projects)
  const isLoading = useProjectStore((s) => s.isLoading)
  const error = useProjectStore((s) => s.error)
  const fetchProjects = useProjectStore((s) => s.fetchProjects)
  const createProject = useProjectStore((s) => s.createProject)

  const [tab, setTab] = useState<ProjectStatus>('active')
  const [showForm, setShowForm] = useState(false)

  const scope = useMemo(() => ({ communityId, teamId }), [communityId, teamId])
  const access = getProjectAccess(role, teamId, team?.myRole ?? null)

  useProjectRealtime(scope)

  useEffect(() => {
    fetchProjects(scope)
  }, [scope, fetchProjects])

  const visible = useMemo(
    () =>
      projects
        .filter((project) => project.status === tab)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [projects, tab],
  )

  if (projectId) {
    return <ProjectBoard scope={scope} projectId={projectId} access={access} />
  }

  return (
    <section className={styles.root}>
      {teamId && (
        <Link to={`/communities/${communityId}/teams/${teamId}`} className={boardStyles.back}>
          &larr; Back to team
        </Link>
      )}

      <header className={styles.header}>
        <h2 className={styles.title}>{team ? `${team.name} projects` : 'Projects'}</h2>
        {access.canManageProjects && !showForm && (
          <div className={styles.headerAction}>
            <Button type="button" onClick={() => setShowForm(true)}>
              New project
            </Button>
          </div>
        )}
      </header>

      {showForm && (
        <ProjectForm
          onSubmit={async (payload) => {
            await createProject(scope, payload)
          }}
          onClose={() => setShowForm(false)}
        />
      )}

      <div className={styles.tabs}>
        <button
          type="button"
          className={tab === 'active' ? `${styles.tab} ${styles.tabActive}` : styles.tab}
          aria-pressed={tab === 'active'}
          onClick={() => setTab('active')}
        >
          Active
        </button>
        <button
          type="button"
          className={tab === 'archived' ? `${styles.tab} ${styles.tabActive}` : styles.tab}
          aria-pressed={tab === 'archived'}
          onClick={() => setTab('archived')}
        >
          Archived
        </button>
      </div>

      {isLoading && projects.length === 0 && <p className={styles.status}>Loading projects...</p>}

      {error && (
        <div className={styles.errorBox} role="alert">
          <p>{error}</p>
          <div className={styles.headerAction}>
            <Button type="button" variant="ghost" onClick={() => fetchProjects(scope)}>
              Try again
            </Button>
          </div>
        </div>
      )}

      {!isLoading && !error && visible.length === 0 && (
        <p className={styles.status}>
          {tab === 'active' ? 'No active projects yet.' : 'No archived projects.'}
        </p>
      )}

      <ul className={styles.list}>
        {visible.map((project) => (
          <li key={project._id} className={styles.card}>
            <Link to={`${getProjectsPath(scope)}/${project._id}`} className={styles.cardLink}>
              <div className={styles.cardTop}>
                <h3 className={styles.cardName}>{project.name}</h3>
                {project.status === 'archived' && <span className={styles.badge}>Archived</span>}
              </div>
              {project.description && (
                <p className={styles.cardDescription}>{project.description}</p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}