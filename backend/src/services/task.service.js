import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import CommunityMember from '../models/CommunityMember.js';
import TeamMember from '../models/TeamMember.js';
import ApiError from '../utils/ApiError.js';

const ASSIGNEE_FIELDS = 'username displayName avatar';

function toTaskResponse(task, activeIds) {
  const { assignee } = task;

  return {
    _id: task._id,
    project: String(task.project),
    community: String(task.community),
    team: task.team ? String(task.team) : null,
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

function findCurrentMembers(sample, userIds) {
  const users = { $in: userIds };

  if (sample.team) {
    return TeamMember.find({ team: sample.team, user: users }).select('user');
  }

  return CommunityMember.find({ community: sample.community, user: users }).select('user');
}

async function present(tasks) {
  if (tasks.length === 0) return [];

  const populated = await Task.populate(tasks, { path: 'assignee', select: ASSIGNEE_FIELDS });
  const assigneeIds = populated.filter((task) => task.assignee).map((task) => task.assignee._id);

  const memberships =
    assigneeIds.length > 0 ? await findCurrentMembers(populated[0], assigneeIds) : [];

  const activeIds = new Set(memberships.map((membership) => String(membership.user)));

  return populated.map((task) => toTaskResponse(task, activeIds));
}

async function presentOne(task) {
  const [response] = await present([task]);

  return response;
}

async function findProject(scope, projectId) {
  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(404, 'Project not found');
  }

  const project = await Project.findOne({
    _id: projectId,
    community: scope.community,
    team: scope.team,
  });

  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  return project;
}

async function findEditableProject(scope, projectId) {
  const project = await findProject(scope, projectId);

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

async function assertMember(scope, userId) {
  if (!userId) return;

  const isMember = scope.team
    ? await TeamMember.exists({ team: scope.team, user: userId })
    : await CommunityMember.exists({ community: scope.community, user: userId });

  if (!isMember) {
    throw new ApiError(
      400,
      scope.team
        ? 'The assignee must be a member of this team'
        : 'The assignee must be a member of this community',
    );
  }
}

export async function getTasks(scope, projectId) {
  await findProject(scope, projectId);

  const tasks = await Task.find({ project: projectId }).sort({ createdAt: 1, _id: 1 });

  return present(tasks);
}

export async function createTask(
  scope,
  projectId,
  { title, description, assignee, dueDate },
  userId,
) {
  const project = await findEditableProject(scope, projectId);

  await assertMember(scope, assignee);

  const task = await Task.create({
    project: project._id,
    community: scope.community,
    team: scope.team,
    title,
    description,
    assignee: assignee ?? null,
    dueDate: dueDate ?? null,
    createdBy: userId,
  });

  return presentOne(task);
}

export async function updateTask(scope, projectId, taskId, changes) {
  await findEditableProject(scope, projectId);
  assertTaskId(taskId);
  await assertMember(scope, changes.assignee);

  const task = await Task.findOneAndUpdate(
    { _id: taskId, project: projectId, community: scope.community },
    changes,
    { returnDocument: 'after', runValidators: true },
  );

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return presentOne(task);
}

export async function deleteTask(scope, projectId, taskId) {
  await findEditableProject(scope, projectId);
  assertTaskId(taskId);

  const task = await Task.findOneAndDelete({
    _id: taskId,
    project: projectId,
    community: scope.community,
  });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  return task;
}

export async function changeTaskStatus(scope, projectId, taskId, status, actor) {
  await findEditableProject(scope, projectId);
  assertTaskId(taskId);

  const task = await Task.findOne({
    _id: taskId,
    project: projectId,
    community: scope.community,
  });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const isAssignee = task.assignee && String(task.assignee) === String(actor.userId);

  if (!actor.isManager && !isAssignee) {
    throw new ApiError(403, 'You can only move tasks assigned to you');
  }

  const finished = status === 'done' && task.status !== 'done';

  task.status = status;
  await task.save();

  return { task: await presentOne(task), finished };
}

export async function claimTask(scope, projectId, taskId, userId) {
  await findEditableProject(scope, projectId);
  assertTaskId(taskId);

  if (scope.team) {
    await assertMember(scope, userId);
  }

  const filter = { _id: taskId, project: projectId, community: scope.community };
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