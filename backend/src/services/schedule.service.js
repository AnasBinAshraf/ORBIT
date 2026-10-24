import mongoose from 'mongoose';
import Message from '../models/Message.js';
import Schedule from '../models/Schedule.js';
import ScheduleResponse from '../models/ScheduleResponse.js';
import ApiError from '../utils/ApiError.js';
import { findBest, hasStarted, isValidCell, isValidFixStart } from '../utils/scheduleCalc.js';
import { toMessageResponse } from './message.service.js';

const AUTHOR_FIELDS = 'username displayName avatar';

function groupResponses(responses) {
  const grouped = new Map();

  for (const response of responses) {
    const key = String(response.schedule);

    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(response);
  }

  return grouped;
}

function toScheduleResponse(schedule, responses) {
  return {
    _id: String(schedule._id),
    title: schedule.title,
    mode: schedule.mode,
    days: schedule.days.map((day) => ({
      start: day.start.toISOString(),
      end: day.end.toISOString(),
    })),
    slotMinutes: schedule.slotMinutes,
    lengthMinutes: schedule.lengthMinutes,
    fixedStart: schedule.fixedStart,
    closed: Boolean(schedule.closedAt),
    closedAt: schedule.closedAt,
    totalResponders: responses.length,
    responses: responses.map((response) => ({
      userId: String(response.user),
      cells: response.cells,
    })),
    best: findBest(schedule, responses),
    myCells: [],
  };
}

function findMine(responses, userId) {
  const mine = responses.find((response) => String(response.user) === String(userId));

  return mine ? mine.cells : [];
}

async function loadResults(schedule, userId) {
  const responses = await ScheduleResponse.find({ schedule: schedule._id }).select('user cells');

  return {
    schedule: toScheduleResponse(schedule, responses),
    myCells: findMine(responses, userId),
  };
}

async function findSchedule(channelId, messageId) {
  if (!mongoose.isValidObjectId(messageId)) {
    throw new ApiError(404, 'Schedule not found');
  }

  const message = await Message.findOne({
    _id: messageId,
    channel: channelId,
    kind: 'schedule',
  }).select('schedule');
  const schedule = message ? await Schedule.findById(message.schedule) : null;

  if (!schedule) {
    throw new ApiError(404, 'Schedule not found');
  }

  return schedule;
}

export async function attachSchedules(messages, userId) {
  const scheduleIds = messages
    .filter((message) => message.kind === 'schedule' && message.schedule)
    .map((message) => message.schedule);

  if (scheduleIds.length === 0) return messages;

  const [schedules, responses] = await Promise.all([
    Schedule.find({ _id: { $in: scheduleIds } }),
    ScheduleResponse.find({ schedule: { $in: scheduleIds } }).select('schedule user cells'),
  ]);
  const schedulesById = new Map(schedules.map((schedule) => [String(schedule._id), schedule]));
  const responsesBySchedule = groupResponses(responses);

  return messages.map((message) => {
    if (message.kind !== 'schedule') return message;

    const schedule = schedulesById.get(message.schedule);

    if (!schedule) return { ...message, schedule: null };

    const scheduleResponses = responsesBySchedule.get(message.schedule) ?? [];

    return {
      ...message,
      schedule: {
        ...toScheduleResponse(schedule, scheduleResponses),
        myCells: findMine(scheduleResponses, userId),
      },
    };
  });
}

export async function createSchedule(channel, userId, data) {
  const schedule = await Schedule.create({
    community: channel.community,
    channel: channel._id,
    creator: userId,
    title: data.title,
    mode: data.mode,
    days: data.days.map((day) => ({ start: new Date(day.start), end: new Date(day.end) })),
    slotMinutes: data.slotMinutes,
    lengthMinutes: data.lengthMinutes,
  });

  try {
    const message = await Message.create({
      community: channel.community,
      channel: channel._id,
      author: userId,
      content: data.title,
      kind: 'schedule',
      schedule: schedule._id,
    });

    await message.populate('author', AUTHOR_FIELDS);

    return { ...toMessageResponse(message), schedule: toScheduleResponse(schedule, []) };
  } catch (error) {
    await Schedule.deleteOne({ _id: schedule._id });
    throw error;
  }
}

export async function saveAvailability(channel, messageId, userId, cells) {
  const schedule = await findSchedule(channel._id, messageId);

  if (schedule.closedAt) {
    throw new ApiError(409, 'This schedule is already fixed');
  }

  const chosen = [...new Set(cells)];

  if (chosen.some((cell) => !isValidCell(schedule, cell))) {
    throw new ApiError(400, 'Some of those slots are not part of this schedule');
  }

  const previous = await ScheduleResponse.findOne({ schedule: schedule._id, user: userId }).select(
    'cells',
  );
  const before = new Set(previous?.cells ?? []);
  const now = Date.now();

    if (chosen.some((cell) => hasStarted(schedule, cell, now) && !before.has(cell))) {
    throw new ApiError(400, 'You cannot add slots that have already started');
  }

    const kept = (previous?.cells ?? []).filter(
      (cell) => hasStarted(schedule, cell, now) && !chosen.includes(cell),
    );
  const next = [...new Set([...chosen, ...kept])].sort((a, b) => a - b);

  if (next.length === 0) {
    await ScheduleResponse.deleteOne({ schedule: schedule._id, user: userId });
  } else {
    await ScheduleResponse.updateOne(
      { schedule: schedule._id, user: userId },
      { $set: { cells: next } },
      { upsert: true },
    );
  }

  return loadResults(schedule, userId);
}

export async function fixSchedule(channel, messageId, userId, start) {
  const schedule = await findSchedule(channel._id, messageId);
  const startMs = new Date(start).getTime();

  if (!isValidFixStart(schedule, startMs)) {
    throw new ApiError(400, 'That start time does not fit this schedule');
  }

  const now = new Date();
  const fixed = await Schedule.findOneAndUpdate(
    { _id: schedule._id, closedAt: null },
    { fixedStart: new Date(startMs), closedAt: now, closedBy: userId },
    { returnDocument: 'after' },
  );

  if (!fixed) {
    throw new ApiError(409, 'This schedule is already fixed');
  }

  return loadResults(fixed, userId);
}