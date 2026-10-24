import Schedule from '../models/Schedule.js';
import ScheduleResponse from '../models/ScheduleResponse.js';

export async function deleteSchedulesWhere(filter, session) {
  const ids = await Schedule.distinct('_id', filter).session(session ?? null);

  if (ids.length === 0) return;

  await ScheduleResponse.deleteMany({ schedule: { $in: ids } }, { session });
  await Schedule.deleteMany({ _id: { $in: ids } }, { session });
}