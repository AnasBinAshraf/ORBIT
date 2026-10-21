import { z } from 'zod';
import { PROJECT_STATUSES } from '../models/Project.js';

const name = z
  .string()
  .trim()
  .min(2, 'Project name must be at least 2 characters')
  .max(60, 'Project name must be at most 60 characters');

const description = z
  .string()
  .trim()
  .max(300, 'Description must be at most 300 characters');

export const createProjectSchema = z.object({
  name,
  description: description.optional().default(''),
});

export const updateProjectSchema = z
  .object({
    name: name.optional(),
    description: description.optional(),
    status: z.enum(PROJECT_STATUSES, { error: 'Unsupported project status' }).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });