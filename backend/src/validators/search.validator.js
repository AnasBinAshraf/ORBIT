import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2, 'Type at least 2 characters').max(100, 'Search is too long'),
  channelId: objectId.optional(),
  before: objectId.optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});