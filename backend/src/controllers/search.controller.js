import { searchMessages } from '../services/search.service.js';
import { searchQuerySchema } from '../validators/search.validator.js';
import ApiError from '../utils/ApiError.js';

export async function search(req, res) {
  const parsed = searchQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0].message);
  }

    const result = await searchMessages(
    req.params.communityId,
    req.membership.role,
    parsed.data,
  );

  res.json(result);
}