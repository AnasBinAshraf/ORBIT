import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  changeTaskStatus,
  claimTask,
} from '../services/task.service.js';
import { emitTaskCreated, emitTaskUpdated, emitTaskDeleted } from '../sockets/task.events.js';
import { notify } from '../sockets/notification.events.js';
import { canManageInScope } from '../utils/projectAccess.js';
import { getTeamAudience } from '../sockets/team.events.js';

export async function list(req, res) {
  const tasks = await getTasks(req.projectScope, req.params.projectId);

  res.json({ tasks });
}

export async function create(req, res) {
  const task = await createTask(req.projectScope, req.params.projectId, req.body, req.user.id);

  await emitTaskCreated(task);

  res.status(201).json({ task });
}

export async function update(req, res) {
  const { projectId, taskId } = req.params;
  const task = await updateTask(req.projectScope, projectId, taskId, req.body);

  await emitTaskUpdated(task);

  res.json({ task });
}

export async function remove(req, res) {
  const { projectId, taskId } = req.params;
  const task = await deleteTask(req.projectScope, projectId, taskId);

  await emitTaskDeleted(task);

  res.status(204).send();
}

export async function setStatus(req, res) {
  const { projectId, taskId } = req.params;
  const scope = req.projectScope;
  const isManager = canManageInScope(scope, req.membership, req.teamMember, 'task:manage');

  const { task, finished } = await changeTaskStatus(
    scope,
    projectId,
    taskId,
    req.body.status,
    { userId: req.user.id, isManager },
  );

  await emitTaskUpdated(task);

  const creatorCanOpen =
    !scope.team || (await getTeamAudience(scope.team, scope.community)).has(task.createdBy);

  if (finished && task.createdBy !== req.user.id && creatorCanOpen) {
    await notify({
      recipient: task.createdBy,
      actor: req.user.id,
      type: 'task_done',
      community: scope.community,
      project: projectId,
      team: scope.team,
      subject: task.title,
    });
  }

  res.json({ task });
}

export async function claim(req, res) {
  const { projectId, taskId } = req.params;
  const task = await claimTask(req.projectScope, projectId, taskId, req.user.id);

  await emitTaskUpdated(task);

  res.json({ task });
}