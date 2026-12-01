import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { receiveFile } from '../middleware/upload.js';
import { uploadRateLimiter, bulkDeleteRateLimiter } from '../middleware/rateLimit.js';
import { requireUnblocked } from '../middleware/requireUnblocked.js';
import {
  createMessageSchema,
  editMessageSchema,
  uploadMessageSchema,
  voiceMessageSchema,
  reactionSchema,
  bulkDeleteSchema,
  hideMessagesSchema,
} from '../validators/message.validator.js';
import {
  list,
  create,
  edit,
  remove,
  bulkRemove,
  hide,
  upload,
  voice,
  react,
} from '../controllers/conversationMessage.controller.js';

const router = Router({ mergeParams: true });

router.get('/', list);
router.post('/bulk-delete', bulkDeleteRateLimiter, validate(bulkDeleteSchema), bulkRemove);
router.post('/hide', bulkDeleteRateLimiter, validate(hideMessagesSchema), hide);
router.post('/', requireUnblocked, validate(createMessageSchema), create);
router.post(
  '/upload',
  requireUnblocked,
  uploadRateLimiter,
  receiveFile,
  validate(uploadMessageSchema),
  upload,
);
router.post(
  '/voice',
  requireUnblocked,
  uploadRateLimiter,
  receiveFile,
  validate(voiceMessageSchema),
  voice,
);
router.patch('/:messageId', validate(editMessageSchema), edit);
router.put('/:messageId/reactions', requireUnblocked, validate(reactionSchema), react);
router.delete('/:messageId', remove);

export default router;