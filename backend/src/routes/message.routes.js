import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireCanPost } from '../middleware/requireCanPost.js';
import { receiveFile } from '../middleware/upload.js';
import { uploadRateLimiter, bulkDeleteRateLimiter } from '../middleware/rateLimit.js';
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
  seen,
} from '../controllers/message.controller.js';

const router = Router({ mergeParams: true });

router.get('/', list);
router.get('/:messageId/seen', seen);
router.post('/', requireCanPost, validate(createMessageSchema), create);
router.post('/bulk-delete', bulkDeleteRateLimiter, validate(bulkDeleteSchema), bulkRemove);
router.post('/hide', bulkDeleteRateLimiter, validate(hideMessagesSchema), hide);
router.post(
  '/upload',
  requireCanPost,
  uploadRateLimiter,
  receiveFile,
  validate(uploadMessageSchema),
  upload,
);
router.post(
  '/voice',
  requireCanPost,
  uploadRateLimiter,
  receiveFile,
  validate(voiceMessageSchema),
  voice,
);
router.patch('/:messageId', validate(editMessageSchema), edit);
router.put('/:messageId/reactions', validate(reactionSchema), react);
router.delete('/:messageId', remove);

export default router;