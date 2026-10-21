import { getProjects, createProject, updateProject } from '../services/project.service.js';
import { emitProjectCreated, emitProjectUpdated } from '../sockets/project.events.js';

export async function list(req, res) {
  const projects = await getProjects(req.params.communityId, req.query.status);

  res.json({ projects });
}

export async function create(req, res) {
  const project = await createProject(req.params.communityId, req.body, req.user.id);

  emitProjectCreated(project);

  res.status(201).json({ project });
}

export async function update(req, res) {
  const { communityId, projectId } = req.params;
  const project = await updateProject(communityId, projectId, req.body);

  emitProjectUpdated(project);

  res.json({ project });
}