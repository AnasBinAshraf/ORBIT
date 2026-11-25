import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from './Button'
import TaskCard from './TaskCard'
import TaskForm from './TaskForm'
import { useCommunityMembers } from '../hooks/useCommunityMembers'
import { useTeamMembers } from '../hooks/useTeamMembers'
import { useAuthStore } from '../store/auth.store'
import { confirmAction } from '../store/confirm.store'
import { useProjectStore } from '../store/project.store'
import { useTaskStore } from '../store/task.store'
import { getApiError } from '../utils/getApiError'
import { getProjectsPath } from '../utils/projectPaths'
import type { ProjectAccess } from '../utils/projectAccess'
import type { Assignable, ProjectScope, Task, TaskStatus } from '../types/project'
import styles from '../styles/components/ProjectBoard.module.css'

interface ProjectBoardProps {
  scope: ProjectScope
  projectId: string
  access: ProjectAccess
}

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'done', label: 'Done' },
]

export default function ProjectBoard({ scope, projectId, access }: ProjectBoardProps) {
  const { communityId, teamId } = scope
  const currentUserId = useAuthStore((s) => s.user?._id)
  const communityMembers = useCommunityMembers(communityId)
  const { members: teamMembers } = useTeamMembers(communityId, teamId)
  const members: Assignable[] | null = teamId ? teamMembers : communityMembers

  const project = useProjectStore((s) => s.projects.find((p) => p._id === projectId))
  const projectsLoading = useProjectStore((s) => s.isLoading)
  const updateProject = useProjectStore((s) => s.updateProject)

  const tasks = useTaskStore((s) => s.tasks)
  const isLoading = useTaskStore((s) => s.isLoading)
  const error = useTaskStore((s) => s.error)
  const fetchTasks = useTaskStore((s) => s.fetchTasks)
  const createTask = useTaskStore((s) => s.createTask)
  const updateTask = useTaskStore((s) => s.updateTask)
  const deleteTask = useTaskStore((s) => s.deleteTask)
  const moveTask = useTaskStore((s) => s.moveTask)
  const claimTask = useTaskStore((s) => s.claimTask)

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    fetchTasks(scope, projectId)
  }, [scope, projectId, fetchTasks])

  const memberIds = useMemo(
    () => (members ? new Set(members.map((member) => member.userId)) : null),
    [members],
  )

  const backLink = getProjectsPath(scope)

  if (!project) {
    return (
      <section className={styles.root}>
        <Link to={backLink} className={styles.back}>
          &larr; All projects
        </Link>
        <p className={styles.status}>
          {projectsLoading ? 'Loading project…' : 'This project does not exist.'}
        </p>
      </section>
    )
  }

  const archived = project.status === 'archived'
  const canAddTasks = access.canManageTasks && !archived
  const doneCount = tasks.filter((task) => task.status === 'done').length
  const donePercent = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0

  async function run(action: () => Promise<unknown>) {
    setActionError('')

    try {
      await action()
    } catch (err) {
      setActionError(getApiError(err).message)
    }
  }

  async function handleDelete(task: Task) {
    const confirmed = await confirmAction({
      title: 'Delete task',
      message: `Delete "${task.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!confirmed) return

    run(() => deleteTask(scope, projectId, task._id))
  }

  function openEditor(task: Task) {
    setShowForm(false)
    setEditing(task)
  }

  function closeForm() {
    setShowForm(false)
    setEditing(null)
  }

  return (
    <section className={styles.root}>
      <Link to={backLink} className={styles.back}>
        &larr; All projects
      </Link>

      <header className={styles.header}>
        <div>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>{project.name}</h2>
            {archived && <span className={styles.badge}>Archived</span>}
          </div>
          {project.description && <p className={styles.description}>{project.description}</p>}
        </div>

        <div className={styles.actions}>
          {canAddTasks && !showForm && !editing && (
            <div className={styles.actionButton}>
              <Button type="button" onClick={() => setShowForm(true)}>
                New task
              </Button>
            </div>
          )}
          {access.canManageProjects && (
            <div className={styles.actionButton}>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  run(() =>
                    updateProject(scope, projectId, {
                      status: archived ? 'active' : 'archived',
                    }),
                  )
                }
              >
                {archived ? 'Restore' : 'Archive'}
              </Button>
            </div>
          )}
        </div>
      </header>

      {(showForm || editing) && (
        <TaskForm
          key={editing?._id ?? 'new'}
          members={members}
          task={editing ?? undefined}
          onSubmit={(input) =>
            editing
              ? updateTask(scope, projectId, editing._id, input)
              : createTask(scope, projectId, input)
          }
          onClose={closeForm}
        />
      )}

      {actionError && (
        <p className={styles.actionError} role="alert">
          {actionError}
        </p>
      )}

      {isLoading && tasks.length === 0 && <p className={styles.status}>Loading tasks…</p>}

      {error && (
        <div className={styles.errorBox} role="alert">
          <p>{error}</p>
          <div className={styles.actionButton}>
            <Button type="button" variant="ghost" onClick={() => fetchTasks(scope, projectId)}>
              Try again
            </Button>
          </div>
        </div>
      )}

      {tasks.length > 0 && (
        <div className={styles.progress}>
          <p className={styles.progressText}>
            {doneCount} of {tasks.length} done
          </p>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label="Tasks done"
            aria-valuemin={0}
            aria-valuemax={tasks.length}
            aria-valuenow={doneCount}
          >
            <div className={styles.progressFill} style={{ width: `${donePercent}%` }} />
          </div>
        </div>
      )}

      <div className={styles.columns}>
        {COLUMNS.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column.status)

          return (
            <section key={column.status} className={styles.column}>
              <h3 className={styles.columnHeader}>
                {column.label}
                <span className={styles.count}>{columnTasks.length}</span>
              </h3>

              {columnTasks.length === 0 ? (
                <p className={styles.empty}>No tasks</p>
              ) : (
                <ul className={styles.taskList}>
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      canManage={access.canManageTasks}
                      currentUserId={currentUserId}
                      memberIds={memberIds}
                      readOnly={archived}
                      onMove={(target, status) =>
                        run(() => moveTask(scope, projectId, target._id, status))
                      }
                      onClaim={(target) => run(() => claimTask(scope, projectId, target._id))}
                      onEdit={openEditor}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </section>
  )
}