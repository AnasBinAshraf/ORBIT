import { getProjects, createProject, updateProject } from '../services/project.service.js';
import { emitProjectCreated, emitProjectUpdated } from '../sockets/project.events.js';

export async function list(req, res) {
  const projects = await getProjects(req.projectScope, req.query.status);

  res.json({ projects });
}

export async function create(req, res) {
  const project = await createProject(req.projectScope, req.body, req.user.id);

  await emitProjectCreated(project);

  res.status(201).json({ project });
}

export async function update(req, res) {
  const project = await updateProject(req.projectScope, req.params.projectId, req.body);

  await emitProjectUpdated(project);

  res.json({ project });
}