import { searchUsers } from '../services/userSearch.service.js';
import { userSearchSchema } from '../validators/userSearch.validator.js';
import ApiError from '../utils/ApiError.js';

export async function findUsers(req, res) {
  const parsed = userSearchSchema.safeParse(req.query);

  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0].message);
  }

  const users = await searchUsers(req.user.id, parsed.data.q);

  res.json({ users });
}