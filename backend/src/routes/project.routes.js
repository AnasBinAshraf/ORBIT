import { Router } from 'express';
import { requireProjectPermission } from '../middleware/requireProjectScope.js';
import { validate } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validator.js';
import { list, create, update } from '../controllers/project.controller.js';
import taskRoutes from './task.routes.js';

const router = Router({ mergeParams: true });

const canManageProjects = requireProjectPermission('project:manage');

router.get('/', list);
router.post('/', canManageProjects, validate(createProjectSchema), create);
router.patch('/:projectId', canManageProjects, validate(updateProjectSchema), update);
router.use('/:projectId/tasks', taskRoutes);

export default router;