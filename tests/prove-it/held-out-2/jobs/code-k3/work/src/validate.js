import { parseTime } from './time.js';

const STATUSES = ['DQ', 'DNS'];

/** Throws an Error for the first mistake in the meet. */
export function validate(meet) {
  const clubs = new Set(meet.clubs.map((club) => club.id));
  for (const event of meet.events) {
    const lanes = new Set();
    for (const entry of event.entries) {
      const mistake = findMistake(entry, clubs, lanes);
      if (mistake) {
        throw new Error(`Event ${event.number}, lane ${entry.lane}: ${mistake}`);
      }
      lanes.add(entry.lane);
    }
  }
}

function findMistake({ lane, club, time, status }, clubs, lanes) {
  if (lanes.has(lane)) return 'the lane is used twice';
  if (!clubs.has(club)) return `there is no club "${club}"`;
  if (time != null && status != null) return 'there is a time and a status';
  if (time == null && status == null) return 'there is no time and no status';
  if (status != null) return STATUSES.includes(status) ? null : `"${status}" is not a status`;
  try {
    parseTime(time);
    return null;
  } catch (error) {
    return error.message;
  }
}
