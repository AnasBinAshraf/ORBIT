import { z } from 'zod';
import { CHANNEL_TYPES, CHANNEL_MIN_ROLES } from '../models/Channel.js';

export const createChannelSchema = z
  .object({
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
    type: z.enum(CHANNEL_TYPES, { error: 'Unsupported channel type' }).optional().default('text'),
    minRole: z
      .enum(CHANNEL_MIN_ROLES, { error: 'Unsupported access level' })
      .optional()
      .default('member'),
  })
  .refine((data) => data.type === 'text' || data.minRole === 'member', {
    message: 'Voice channels cannot be restricted yet',
    path: ['minRole'],
  });