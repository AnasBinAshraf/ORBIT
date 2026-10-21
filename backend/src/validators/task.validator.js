import { z } from 'zod';
import { TASK_STATUSES } from '../models/Task.js';

const title = z
  .string()
  .trim()
  .min(2, 'Task title must be at least 2 characters')
  .max(120, 'Task title must be at most 120 characters');

const description = z
  .string()
  .trim()
  .max(1000, 'Description must be at most 1000 characters');

const assignee = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid user id');

const dueDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid due date');

export const createTaskSchema = z.object({
  title,
  description: description.optional().default(''),
  assignee: assignee.nullable().optional(),
  dueDate: dueDate.nullable().optional(),
});

export const updateTaskSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    assignee: assignee.nullable().optional(),
    dueDate: dueDate.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update' });

export const updateStatusSchema = z.object({
  status: z.enum(TASK_STATUSES, { error: 'Unsupported task status' }),
});