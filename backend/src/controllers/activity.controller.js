import { getActivity } from '../services/activity.service.js';

export async function list(req, res) {
  const { before, limit } = req.query;
    const result = await getActivity(req.params.communityId, req.membership.role, { before, limit });

  res.json(result);
}