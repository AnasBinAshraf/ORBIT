import { z } from 'zod';
import { MAX_MESSAGE_LENGTH, MAX_VOICE_SECONDS, ALLOWED_REACTIONS } from '../models/Message.js';

const content = z
  .string()
  .trim()
  .min(1, 'Message cannot be empty')
  .max(MAX_MESSAGE_LENGTH, `Message must be at most ${MAX_MESSAGE_LENGTH} characters`);
const replyTo = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid message to reply to')
  .optional();
export const createMessageSchema = z.object({ content, replyTo });

export const editMessageSchema = z.object({ content });

export const uploadMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .max(MAX_MESSAGE_LENGTH, `Message must be at most ${MAX_MESSAGE_LENGTH} characters`)
    .optional()
    .default(''),
    replyTo,
});
export const voiceMessageSchema = z.object({
  duration: z.coerce
    .number({ error: 'Invalid recording length' })
    .min(1, 'Recording is too short')
    .max(MAX_VOICE_SECONDS, 'Recording is too long'),
  replyTo,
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