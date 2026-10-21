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

export async function list(req, res) {
  const { communityId, projectId } = req.params;
  const tasks = await getTasks(communityId, projectId);

  res.json({ tasks });
}

export async function create(req, res) {
  const { communityId, projectId } = req.params;
  const task = await createTask(communityId, projectId, req.body, req.user.id);

  emitTaskCreated(task);

  res.status(201).json({ task });
}

export async function update(req, res) {
  const { communityId, projectId, taskId } = req.params;
  const task = await updateTask(communityId, projectId, taskId, req.body);

  emitTaskUpdated(task);

  res.json({ task });
}

export async function remove(req, res) {
  const { communityId, projectId, taskId } = req.params;
  const task = await deleteTask(communityId, projectId, taskId);

  emitTaskDeleted(task);

  res.status(204).send();
}

export async function setStatus(req, res) {
  const { communityId, projectId, taskId } = req.params;
  const { task, finished } = await changeTaskStatus(
    communityId,
    projectId,
    taskId,
    req.body.status,
    req.membership,
  );

  emitTaskUpdated(task);

  if (finished && task.createdBy !== req.user.id) {
    await notify({
      recipient: task.createdBy,
      actor: req.user.id,
      type: 'task_done',
      community: communityId,
      project: projectId,
      subject: task.title,
    });
  }

  res.json({ task });
}

export async function claim(req, res) {
  const { communityId, projectId, taskId } = req.params;
  const task = await claimTask(communityId, projectId, taskId, req.user.id);

  emitTaskUpdated(task);

  res.json({ task });
}