import { recordActivity } from '../services/activity.service.js';
import { emitActivityNew } from '../sockets/activity.events.js';

export async function logActivity(communityId, type, actorId, options) {
  try {
    const entry = await recordActivity(communityId, type, actorId, options);
    if (entry) await emitActivityNew(entry);
  } catch (error) {
    console.error('Failed to log activity:', error.message);
  }
}