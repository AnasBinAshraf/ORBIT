import { getChannels } from '../services/channel.service.js';

export async function list(req, res) {
  const channels = await getChannels(req.params.communityId);

  res.json({ channels });
}