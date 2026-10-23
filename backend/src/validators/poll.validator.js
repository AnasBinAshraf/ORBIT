import { z } from 'zod';
import {
  MAX_QUESTION_LENGTH,
  MAX_OPTION_LENGTH,
  MIN_OPTIONS,
  MAX_OPTIONS,
  MIN_DURATION_MS,
  MAX_DURATION_MS,
} from '../models/Poll.js';

const question = z
  .string()
  .trim()
  .min(1, 'Question is required')
  .max(MAX_QUESTION_LENGTH, `Question must be at most ${MAX_QUESTION_LENGTH} characters`);

const option = z
  .string()
  .trim()
  .min(1, 'Options cannot be empty')
  .max(MAX_OPTION_LENGTH, `Options must be at most ${MAX_OPTION_LENGTH} characters`);

const options = z
  .array(option)
  .min(MIN_OPTIONS, `A poll needs at least ${MIN_OPTIONS} options`)
  .max(MAX_OPTIONS, `A poll can have at most ${MAX_OPTIONS} options`)
  .refine(
    (list) => new Set(list.map((text) => text.toLowerCase())).size === list.length,
    'Options must be different from each other',
  );

const closesAt = z
  .iso.datetime()
  .nullable()
  .default(null)
  .refine((value) => {
    if (!value) return true;

    const wait = new Date(value).getTime() - Date.now();

    return wait >= MIN_DURATION_MS && wait <= MAX_DURATION_MS;
  }, 'Close time must be between 5 minutes and 30 days from now');

export const createPollSchema = z.object({
  question,
  options,
  allowMultiple: z.boolean().default(false),
  anonymous: z.boolean().default(false),
  closesAt,
});

export const voteSchema = z.object({
  options: z.array(z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid option')).max(MAX_OPTIONS),
});