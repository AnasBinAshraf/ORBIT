import mongoose from 'mongoose';
import Project from '../models/Project.js';
import ApiError from '../utils/ApiError.js';

export function getProjects(scope, status) {
  return Project.find({
    community: scope.community,
    team: scope.team,
    status: status === 'archived' ? 'archived' : 'active',
  }).sort({ createdAt: -1 });
}

export function createProject(scope, { name, description }, userId) {
  return Project.create({
    community: scope.community,
    team: scope.team,
    name,
    description,
    createdBy: userId,
  });
}

export async function updateProject(scope, projectId, changes) {
  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(404, 'Project not found');
  }

  const project = await Project.findOneAndUpdate(
    { _id: projectId, community: scope.community, team: scope.team },
    changes,
    { returnDocument: 'after', runValidators: true },
  );

  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  return project;
}