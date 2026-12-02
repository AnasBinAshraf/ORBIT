import { z } from 'zod';

export const createCommunitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Community name must be at least 3 characters')
    .max(50, 'Community name must be at most 50 characters'),
  description: z
    .string()
    .trim()
    .max(300, 'Description must be at most 300 characters')
    .optional()
    .default(''),
});

export const joinCommunitySchema = z.object({
  code: z.string().trim().min(1, 'Invite code is required').max(32),
});

export const transferOwnershipSchema = z.object({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid user id'),
});

export const changeRoleSchema = z.object({
    role: z.enum(['admin', 'moderator', 'member']),
});

export const banMemberSchema = z.object({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid user id'),
  reason: z.string().trim().max(200, 'Reason must be at most 200 characters').optional().default(''),
});

export const updateSettingsSchema = z
  .object({
    joinMode: z.enum(['open', 'approval']).optional(),
    visibility: z.enum(['public', 'private']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const communitySearchSchema = z.object({
  q: z.string().trim().min(2, 'Type at least 2 characters').max(50, 'Search is too long'),
  cursor: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid cursor')
    .optional(),
});

export const updateCommunitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Community name must be at least 3 characters')
      .max(50, 'Community name must be at most 50 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(300, 'Description must be at most 300 characters')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });