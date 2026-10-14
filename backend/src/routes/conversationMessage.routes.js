import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { receiveFile } from '../middleware/upload.js';
import { uploadRateLimiter } from '../middleware/rateLimit.js';
import {
  createMessageSchema,
  editMessageSchema,
  uploadMessageSchema,
} from '../validators/message.validator.js';
import {
  list,
  create,
  edit,
  remove,
  upload,
} from '../controllers/conversationMessage.controller.js';

const router = Router({ mergeParams: true });

router.get('/', list);
router.post('/', validate(createMessageSchema), create);
router.post('/upload', uploadRateLimiter, receiveFile, validate(uploadMessageSchema), upload);
router.patch('/:messageId', validate(editMessageSchema), edit);
router.delete('/:messageId', remove);

export default router;