import mongoose from 'mongoose';
import Project from '../models/Project.js';
import ApiError from '../utils/ApiError.js';

export function getProjects(communityId, status) {
  return Project.find({
    community: communityId,
    status: status === 'archived' ? 'archived' : 'active',
  }).sort({ createdAt: -1 });
}

export function createProject(communityId, { name, description }, userId) {
  return Project.create({
    community: communityId,
    name,
    description,
    createdBy: userId,
  });
}

export async function updateProject(communityId, projectId, changes) {
  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(404, 'Project not found');
  }

  const project = await Project.findOneAndUpdate(
    { _id: projectId, community: communityId },
    changes,
    { returnDocument: 'after', runValidators: true },
  );

  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  return project;
}