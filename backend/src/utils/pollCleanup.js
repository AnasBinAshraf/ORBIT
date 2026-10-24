import Poll from '../models/Poll.js';
import PollVote from '../models/PollVote.js';

export async function deletePollsWhere(filter, session) {
  const ids = await Poll.distinct('_id', filter).session(session ?? null);

  if (ids.length === 0) return;

  await PollVote.deleteMany({ poll: { $in: ids } }, { session });
  await Poll.deleteMany({ _id: { $in: ids } }, { session });
}