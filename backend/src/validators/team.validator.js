import { z } from 'zod';
import { TEAM_ROLES } from '../models/TeamMember.js';
import { CHANNEL_TYPES } from '../models/Channel.js';
const name = z
  .string()
  .trim()
  .min(2, 'Team name must be at least 2 characters')
  .max(40, 'Team name must be at most 40 characters');

const description = z
  .string()
  .trim()
  .max(200, 'Description must be at most 200 characters');

const userId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid user id');

export const createTeamSchema = z.object({
  name,
  description: description.optional().default(''),
  leaderId: userId.optional(),
});

export const updateTeamSchema = z
  .object({
    name: name.optional(),
    description: description.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const addTeamMemberSchema = z.object({ userId });

export const setLeaderSchema = z.object({ userId });

export const changeTeamRoleSchema = z.object({
  role: z.enum(
    TEAM_ROLES.filter((role) => role !== 'leader'),
    { error: 'Unsupported team role' },
  ),
});

export const createTeamChannelSchema = z.object({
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
});