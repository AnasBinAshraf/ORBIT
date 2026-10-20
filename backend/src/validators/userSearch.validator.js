import { z } from 'zod';

export const userSearchSchema = z.object({
  q: z.string().trim().min(2, 'Type at least 2 characters').max(24, 'Search is too long'),
});