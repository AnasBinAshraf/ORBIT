import { Router } from 'express';
import { requirePermission } from '../middleware/requirePermission.js';
import { validate } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validator.js';
import { list, create, update } from '../controllers/project.controller.js';

const router = Router({ mergeParams: true });

const canManageProjects = requirePermission('project:manage');

router.get('/', list);
router.post('/', canManageProjects, validate(createProjectSchema), create);
router.patch('/:projectId', canManageProjects, validate(updateProjectSchema), update);

export default router;