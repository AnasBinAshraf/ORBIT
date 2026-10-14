import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { createMessageSchema, editMessageSchema } from '../validators/message.validator.js';
import { list, create, edit, remove } from '../controllers/conversationMessage.controller.js';

const router = Router({ mergeParams: true });

router.get('/', list);
router.post('/', validate(createMessageSchema), create);
router.patch('/:messageId', validate(editMessageSchema), edit);
router.delete('/:messageId', remove);

export default router;