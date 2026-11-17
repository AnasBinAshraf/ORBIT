import { Router } from 'express';
import { requireProjectPermission } from '../middleware/requireProjectScope.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskSchema,
  updateTaskSchema,
  updateStatusSchema,
} from '../validators/task.validator.js';
import { list, create, update, remove, setStatus, claim } from '../controllers/task.controller.js';

const router = Router({ mergeParams: true });

const canManageTasks = requireProjectPermission('task:manage');

router.get('/', list);
router.post('/', canManageTasks, validate(createTaskSchema), create);
router.patch('/:taskId', canManageTasks, validate(updateTaskSchema), update);
router.delete('/:taskId', canManageTasks, remove);
router.patch('/:taskId/status', validate(updateStatusSchema), setStatus);
router.post('/:taskId/claim', claim);

export default router;