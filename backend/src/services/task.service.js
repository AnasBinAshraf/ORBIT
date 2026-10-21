import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import CommunityMember from '../models/CommunityMember.js';
import ApiError from '../utils/ApiError.js';
import { hasPermission } from '../utils/permissions.js';

const ASSIGNEE_FIELDS = 'username displayName avatar';

function toTaskResponse(task, activeIds) {
  const { assignee } = task;

  return {
    _id: task._id,
    project: String(task.project),
    community: String(task.community),
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: task.dueDate,
    createdBy: String(task.createdBy),
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    assignee: assignee
      ? {
          userId: assignee._id,
          username: assignee.username,
          displayName: assignee.displayName,
          avatar: assignee.avatar,
          isMember: activeIds.has(String(assignee._id)),
        }
      : null,
  };
}

async function present(tasks) {
  if (tasks.length === 0) return [];

  const populated = await Task.populate(tasks, { path: 'assignee', select: ASSIGNEE_FIELDS });
  const assigneeIds = populated.filter((task) => task.assignee).map((task) => task.assignee._id);

  const memberships =
    assigneeIds.length > 0
      ? await CommunityMember.find({
          community: populated[0].community,
          user: { $in: assigneeIds },
        }).select('user')
      : [];

  const activeIds = new Set(memberships.map((membership) => String(membership.user)));

  return populated.map((task) => toTaskResponse(task, activeIds));
}

async function presentOne(task) {
  const [response] = await present([task]);

  return response;
}

async function findProject(communityId, projectId) {
  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(404, 'Project not found');
  }

  const project = await Project.findOne({ _id: projectId, community: communityId });

  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  return project;
}

async function findEditableProject(communityId, projectId) {
  const project = await findProject(communityId, projectId);

  if (project.status === 'archived') {
    throw new ApiError(409, 'This project is archived');
  }

  return project;
}

function assertTaskId(taskId) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new ApiError(404, 'Task not found');
  }
}

async function assertMember(communityId, userId) {
  if (!userId) return;

  const isMember = await CommunityMember.exists({ community: communityId, user: userId });

  if (!isMember) {
    throw new ApiError(400, 'The assignee must be a member of this community');
  }
}

export async function getTasks(communityId, projectId) {
  await findProject(communityId, projectId);

  const tasks = await Task.find({ project: projectId }).sort({ createdAt: 1, _id: 1 });

  return present(tasks);
}

export async function createTask(
  communityId,
  projectId,
  { title, description, assignee, dueDate },
  userId,
) {
  const project = await findEditableProject(communityId, projectId);

  await assertMember(communityId, assignee);

  const task = await Task.create({
    project: project._id,
    community: communityId,
    title,
    description,
    assignee: assignee ?? null,
    dueDate: dueDate ?? null,
    createdBy: userId,
  });

  return presentOne(task);
}

export async function updateTask(communityId, projectId, taskId, changes) {
  await findEditableProject(communityId, projectId);
  assertTaskId(taskId);
  await assertMember(communityId, changes.assignee);

  const task = await Task.findOneAndUpdate(
    { _id: taskId, project: projectId, community: communityId },
    changes,
    { returnDocument: 'after', runValidators: true },
  );

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return presentOne(task);
}

export async function deleteTask(communityId, projectId, taskId) {
  await findEditableProject(communityId, projectId);
  assertTaskId(taskId);

  const task = await Task.findOneAndDelete({
    _id: taskId,
    project: projectId,
    community: communityId,
  });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return task;
}

export async function changeTaskStatus(communityId, projectId, taskId, status, membership) {
  await findEditableProject(communityId, projectId);
  assertTaskId(taskId);

  const task = await Task.findOne({ _id: taskId, project: projectId, community: communityId });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const isAssignee = task.assignee && String(task.assignee) === String(membership.user);

  if (!hasPermission(membership.role, 'task:manage') && !isAssignee) {
    throw new ApiError(403, 'You can only move tasks assigned to you');
  }

  const finished = status === 'done' && task.status !== 'done';

  task.status = status;
  await task.save();

  return { task: await presentOne(task), finished };
}

export async function claimTask(communityId, projectId, taskId, userId) {
  await findEditableProject(communityId, projectId);
  assertTaskId(taskId);

  const filter = { _id: taskId, project: projectId, community: communityId };
  const task = await Task.findOneAndUpdate(
    { ...filter, assignee: null },
    { assignee: userId },
    { returnDocument: 'after' },
  );

  if (!task) {
    const exists = await Task.exists(filter);

    throw exists
      ? new ApiError(409, 'This task already has an assignee')
      : new ApiError(404, 'Task not found');
  }

  return presentOne(task);
}