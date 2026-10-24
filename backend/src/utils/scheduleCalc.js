const MINUTE = 60 * 1000;

function toMs(value) {
  return new Date(value).getTime();
}

function findDay(schedule, cell) {
  return schedule.days.find((day) => cell >= toMs(day.start) && cell < toMs(day.end));
}

function daySlots(schedule, day) {
  const size = schedule.slotMinutes * MINUTE;
  const slots = [];

  for (let at = toMs(day.start); at + size <= toMs(day.end); at += size) {
    slots.push(at);
  }

  return slots;
}

export function isValidCell(schedule, cell) {
  if (!Number.isSafeInteger(cell)) return false;

  const day = findDay(schedule, cell);

  if (!day) return false;
  if (schedule.mode === 'day') return cell === toMs(day.start);

  const size = schedule.slotMinutes * MINUTE;

  return (cell - toMs(day.start)) % size === 0 && cell + size <= toMs(day.end);
}

export function isValidFixStart(schedule, start) {
  if (!isValidCell(schedule, start)) return false;
  if (schedule.mode === 'day') return true;

  const day = findDay(schedule, start);

  return start + schedule.lengthMinutes * MINUTE <= toMs(day.end);
}

export function countCells(responses) {
  const counts = new Map();

  for (const response of responses) {
    for (const cell of response.cells) {
      if (!counts.has(cell)) counts.set(cell, []);
      counts.get(cell).push(String(response.user));
    }
  }

  return counts;
}

export function bestWindows(schedule, responses, limit = 3) {
  const size = schedule.slotMinutes * MINUTE;
  const needed = schedule.lengthMinutes / schedule.slotMinutes;
  const people = responses.map((response) => ({
    user: String(response.user),
    cells: new Set(response.cells),
  }));
  const counts = countCells(responses);
  const windows = [];

  for (const day of schedule.days) {
    const slots = daySlots(schedule, day);

    for (let index = 0; index + needed <= slots.length; index++) {
      const cells = slots.slice(index, index + needed);
      const everyone = [];
      let partial = 0;

      for (const person of people) {
        const hits = cells.filter((cell) => person.cells.has(cell)).length;

        if (hits === needed) everyone.push(person.user);
        else if (hits > 0) partial++;
      }

      if (everyone.length === 0) continue;

      windows.push({
        start: new Date(cells[0]).toISOString(),
        end: new Date(cells[0] + needed * size).toISOString(),
        full: everyone.length,
        partial,
        users: everyone,
        overlap: cells.reduce((sum, cell) => sum + (counts.get(cell)?.length ?? 0), 0),
      });
    }
  }

  return windows
    .sort((a, b) => b.full - a.full || b.overlap - a.overlap || a.start.localeCompare(b.start))
    .slice(0, limit);
}

export function bestDays(schedule, responses, limit = 3) {
  const counts = countCells(responses);

  return schedule.days
    .map((day) => {
      const start = toMs(day.start);
      const users = counts.get(start) ?? [];

      return { start: new Date(start).toISOString(), count: users.length, users };
    })
    .filter((day) => day.count > 0)
    .sort((a, b) => b.count - a.count || a.start.localeCompare(b.start))
    .slice(0, limit);
}

export function findBest(schedule, responses, limit = 3) {
  return schedule.mode === 'day'
    ? bestDays(schedule, responses, limit)
    : bestWindows(schedule, responses, limit);
}


export function hasStarted(schedule, cell, now = Date.now()) {
  if (schedule.mode === 'time') return cell <= now;

  const day = findDay(schedule, cell);

  return !day || toMs(day.end) <= now;
}