import { z } from 'zod';
import { MAX_MESSAGE_LENGTH } from '../models/Message.js';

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