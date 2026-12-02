import { searchCommunities } from '../services/communitySearch.service.js';
import { communitySearchSchema } from '../validators/community.validator.js';
import ApiError from '../utils/ApiError.js';

export async function findCommunities(req, res) {
  const parsed = communitySearchSchema.safeParse(req.query);

  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0].message);
  }

  const result = await searchCommunities(req.user.id, parsed.data);

  res.json(result);
}