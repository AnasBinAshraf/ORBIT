import { createSchedule, saveAvailability, fixSchedule } from '../services/schedule.service.js';
import { emitMessageNew } from '../sockets/message.events.js';
import { emitScheduleUpdated } from '../sockets/schedule.events.js';
import { emitChannelActivity } from '../sockets/unread.events.js';
import { publishScheduleNotifications } from '../sockets/notification.events.js';

export async function create(req, res) {
  const message = await createSchedule(req.channel, req.user.id, req.body);

  emitMessageNew(message);
  emitChannelActivity(req.channel, req.user.id);
  publishScheduleNotifications(
    'schedule_created',
    req.channel,
    message._id,
    req.user.id,
    req.body.title,
  );
  res.status(201).json({ message });
}

export async function availability(req, res) {
  const { messageId } = req.params;
  const { schedule, myCells } = await saveAvailability(
    req.channel,
    messageId,
    req.user.id,
    req.body.cells,
  );

  emitScheduleUpdated(req.channel._id, messageId, schedule);
  res.json({ schedule: { ...schedule, myCells } });
}

export async function fix(req, res) {
  const { messageId } = req.params;
  const { schedule, myCells } = await fixSchedule(
    req.channel,
    messageId,
    req.user.id,
    req.body.start,
  );

  emitScheduleUpdated(req.channel._id, messageId, schedule);
  publishScheduleNotifications(
    'schedule_fixed',
    req.channel,
    messageId,
    req.user.id,
    schedule.title,
  );
  res.json({ schedule: { ...schedule, myCells } });
}