import { z } from 'zod';
import { MAX_MESSAGE_LENGTH, ALLOWED_REACTIONS } from '../models/Message.js';

const content = z
  .string()
  .trim()
  .min(1, 'Message cannot be empty')
  .max(MAX_MESSAGE_LENGTH, `Message must be at most ${MAX_MESSAGE_LENGTH} characters`);

export const createMessageSchema = z.object({ content });

export const editMessageSchema = z.object({ content });

export const uploadMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .max(MAX_MESSAGE_LENGTH, `Message must be at most ${MAX_MESSAGE_LENGTH} characters`)
    .optional()
    .default(''),
});

export const reactionSchema = z.object({
  emoji: z.enum(ALLOWED_REACTIONS, { error: 'Unsupported reaction' }),
});

export const bulkDeleteSchema = z.object({
  messageIds: z
    .array(z.string().regex(/^[a-f\d]{24}$/i, 'Invalid message id'))
    .min(1, 'Select at least one message')
    .max(100, 'You can delete at most 100 messages at once')
    .transform((ids) => [...new Set(ids)]),
});