import Avatar from './Avatar'
import { canManageTasks } from '../utils/projectAccess'
import { formatDue, isOverdue } from '../utils/taskDue'
import type { CommunityRole } from '../types/community'
import type { Task, TaskStatus } from '../types/project'
import styles from '../styles/components/ProjectBoard.module.css'

interface TaskCardProps {
  task: Task
  role: CommunityRole
  currentUserId: string | undefined
  memberIds: Set<string> | null
  readOnly: boolean
  onMove: (task: Task, status: TaskStatus) => void
  onClaim: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export default function TaskCard({
  task,
  role,
  currentUserId,
  memberIds,
  readOnly,
  onMove,
  onClaim,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const { assignee } = task
  const isStaff = canManageTasks(role)
  const isAssignee = assignee !== null && assignee.userId === currentUserId
  const canMove = !readOnly && (isStaff || isAssignee)
  const canClaim = !readOnly && assignee === null
  const removed =
    assignee !== null && (memberIds ? !memberIds.has(assignee.userId) : !assignee.isMember)
  const overdue = task.dueDate !== null && isOverdue(task.dueDate, task.status)

  return (
    <li className={styles.task}>
      <h4 className={styles.taskTitle}>{task.title}</h4>
      {task.description && <p className={styles.taskDescription}>{task.description}</p>}

      <div className={styles.taskMeta}>
        {assignee ? (
          <span className={removed ? `${styles.assignee} ${styles.removed}` : styles.assignee}>
            <Avatar name={assignee.displayName} src={assignee.avatar} size="sm" />
            {assignee.displayName}
            {removed && ' (removed)'}
          </span>
        ) : (
          <span className={styles.unassigned}>Unassigned</span>
        )}

        {task.dueDate && (
          <span className={overdue ? `${styles.due} ${styles.overdue}` : styles.due}>
            {overdue ? 'Overdue · ' : 'Due '}
            {formatDue(task.dueDate)}
          </span>
        )}
      </div>

      {(canMove || canClaim || (isStaff && !readOnly)) && (
        <div className={styles.taskActions}>
          {canMove && (
            <select
              className={styles.moveSelect}
              value={task.status}
              onChange={(event) => onMove(task, event.target.value as TaskStatus)}
              aria-label={`Move ${task.title}`}
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          )}
          {canClaim && (
            <button type="button" className={styles.miniButton} onClick={() => onClaim(task)}>
              Claim
            </button>
          )}
          {isStaff && !readOnly && (
            <>
              <button type="button" className={styles.miniButton} onClick={() => onEdit(task)}>
                Edit
              </button>
              <button
                type="button"
                className={`${styles.miniButton} ${styles.miniDanger}`}
                onClick={() => onDelete(task)}
              >
                Delete
              </button>
            </>
          )}
        </div>
      )}
    </li>
  )
}