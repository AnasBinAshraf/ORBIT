import { z } from 'zod';

export const createChannelSchema = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Channel name must be at least 2 characters')
    .max(30, 'Channel name must be at most 30 characters')
    .regex(/^[a-z0-9-]+$/, 'Use only letters, numbers and hyphens'),
  description: z
    .string()
    .trim()
    .max(200, 'Description must be at most 200 characters')
    .optional()
    .default(''),
});