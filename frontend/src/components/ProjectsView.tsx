import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from './Button'
import ProjectBoard from './ProjectBoard'
import ProjectForm from './ProjectForm'
import { useProjectRealtime } from '../hooks/useProjectRealtime'
import { useCommunityStore } from '../store/community.store'
import { useProjectStore } from '../store/project.store'
import { canManageProjects } from '../utils/projectAccess'
import type { ProjectStatus } from '../types/project'
import styles from '../styles/components/ProjectsView.module.css'

interface ProjectsViewProps {
  communityId: string
}

export default function ProjectsView({ communityId }: ProjectsViewProps) {
  const { projectId } = useParams<{ projectId: string }>()
  const role = useCommunityStore(
    (s) => s.communities.find((c) => c._id === communityId)?.role ?? 'member',
  )

  const projects = useProjectStore((s) => s.projects)
  const isLoading = useProjectStore((s) => s.isLoading)
  const error = useProjectStore((s) => s.error)
  const fetchProjects = useProjectStore((s) => s.fetchProjects)
  const createProject = useProjectStore((s) => s.createProject)

  const [tab, setTab] = useState<ProjectStatus>('active')
  const [showForm, setShowForm] = useState(false)

  useProjectRealtime(communityId)

  useEffect(() => {
    fetchProjects(communityId)
  }, [communityId, fetchProjects])

  const visible = useMemo(
    () =>
      projects
        .filter((project) => project.status === tab)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [projects, tab],
  )

  if (projectId) {
    return <ProjectBoard communityId={communityId} projectId={projectId} role={role} />
  }

  return (
    <section className={styles.root}>
      <header className={styles.header}>
        <h2 className={styles.title}>Projects</h2>
        {canManageProjects(role) && !showForm && (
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
            await createProject(communityId, payload)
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
            <Button type="button" variant="ghost" onClick={() => fetchProjects(communityId)}>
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
            <Link
              to={`/communities/${communityId}/projects/${project._id}`}
              className={styles.cardLink}
            >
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