import { parseTime } from './time.js';

/** The record mark for a time of the fastest league swimmer (rules 8 and 9). */
export function recordMark(time, record) {
  if (record == null) return null;
  const standing = parseTime(record);
  if (time < standing) return 'new';
  return time === standing ? 'equal' : null;
}
