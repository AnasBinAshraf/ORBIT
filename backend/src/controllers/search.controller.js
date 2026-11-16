import { searchMessages } from '../services/search.service.js';
import { searchQuerySchema } from '../validators/search.validator.js';
import { getUserTeamIds } from '../utils/teamAccess.js';
import ApiError from '../utils/ApiError.js';

export async function search(req, res) {
  const parsed = searchQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0].message);
  }

  const { communityId } = req.params;
  const teamIds = await getUserTeamIds(communityId, req.user.id);
  const result = await searchMessages(communityId, req.membership.role, teamIds, {
    ...parsed.data,
    userId: req.user.id,
  });

  res.json(result);
}