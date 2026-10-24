import { z } from 'zod';
import {
  SCHEDULE_MODES,
  SLOT_MINUTES,
  MAX_TITLE_LENGTH,
  MAX_DAYS,
  MIN_LENGTH_MINUTES,
  MAX_LENGTH_MINUTES,
  MAX_DAY_MS,
  MAX_LEAD_MS,
  MAX_CELLS,
} from '../models/Schedule.js';

const MINUTE = 60 * 1000;

const title = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(MAX_TITLE_LENGTH, `Title must be at most ${MAX_TITLE_LENGTH} characters`);

const day = z.object({ start: z.iso.datetime(), end: z.iso.datetime() });

export const createScheduleSchema = z
  .object({
    title,
    mode: z.enum(SCHEDULE_MODES),
    days: z
      .array(day)
      .min(1, 'Pick at least one day')
      .max(MAX_DAYS, `A schedule can cover at most ${MAX_DAYS} days`),
    slotMinutes: z
      .number()
      .refine((value) => SLOT_MINUTES.includes(value), 'Slots must be 15 or 30 minutes')
      .optional(),
    lengthMinutes: z
      .number()
      .int()
      .min(MIN_LENGTH_MINUTES, 'Meetings must be at least 15 minutes')
      .max(MAX_LENGTH_MINUTES, 'Meetings can be at most 8 hours')
      .optional(),
  })
  .superRefine((data, ctx) => {
    const fail = (message, path) => ctx.addIssue({ code: 'custom', message, path });
    const days = data.days.map((item) => ({
      start: new Date(item.start).getTime(),
      end: new Date(item.end).getTime(),
    }));
    const now = Date.now();

    if (days.length === 0) return;

    days.forEach((item, index) => {
      if (item.end <= item.start) {
        fail('Each day must end after it starts', ['days', index]);
      } else if (item.end - item.start > MAX_DAY_MS) {
        fail('A day cannot be longer than 25 hours', ['days', index]);
      }

      if (index > 0 && item.start < days[index - 1].end) {
        fail('Days must be in order and must not overlap', ['days', index]);
      }
    });

    if (days[days.length - 1].end <= now) fail('That date range is already over', ['days']);
    if (days[0].start > now + MAX_LEAD_MS) fail('That date range is too far ahead', ['days']);

    if (data.mode !== 'time') return;

    const { slotMinutes, lengthMinutes } = data;

    if (!slotMinutes) return fail('Choose a slot size', ['slotMinutes']);
    if (!lengthMinutes) return fail('Choose a meeting length', ['lengthMinutes']);

    if (lengthMinutes % slotMinutes !== 0) {
      return fail('Meeting length must be a multiple of the slot size', ['lengthMinutes']);
    }

    days.forEach((item, index) => {
      const span = item.end - item.start;

      if (span % (slotMinutes * MINUTE) !== 0) {
        fail('The daily window must be a multiple of the slot size', ['days', index]);
      } else if (span < lengthMinutes * MINUTE) {
        fail('The meeting does not fit inside the daily window', ['days', index]);
      }
    });
  })
  .transform((data) =>
    data.mode === 'day' ? { ...data, slotMinutes: null, lengthMinutes: null } : data,
  );

export const availabilitySchema = z.object({
  cells: z.array(z.number().int()).max(MAX_CELLS, 'Too many slots selected'),
});

export const fixSchema = z.object({ start: z.iso.datetime() });