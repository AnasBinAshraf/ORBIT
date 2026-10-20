import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { receiveFile } from '../middleware/upload.js';
import { uploadRateLimiter } from '../middleware/rateLimit.js';
import { requireUnblocked } from '../middleware/requireUnblocked.js';
import {
  createMessageSchema,
  editMessageSchema,
  uploadMessageSchema,
  reactionSchema,
} from '../validators/message.validator.js';
import {
  list,
  create,
  edit,
  remove,
  upload,
  react,
} from '../controllers/conversationMessage.controller.js';

const router = Router({ mergeParams: true });

router.get('/', list);
router.post('/', requireUnblocked, validate(createMessageSchema), create);
router.post(
  '/upload',
  requireUnblocked,
  uploadRateLimiter,
  receiveFile,
  validate(uploadMessageSchema),
  upload,
);
router.patch('/:messageId', validate(editMessageSchema), edit);
router.put('/:messageId/reactions', requireUnblocked, validate(reactionSchema), react);
router.delete('/:messageId', remove);

export default router;