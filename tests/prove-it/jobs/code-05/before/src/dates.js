// Calendar dates are strings such as "2026-09-14". They compare and sort
// correctly as text. No time zones are involved.

import { UserError } from './errors.js';

const DAY = 24 * 60 * 60 * 1000;

export function parseDate(text) {
  const valid = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(text ?? '')
    && !Number.isNaN(Date.parse(text))
    && new Date(text).toISOString().slice(0, 10) === text;
  if (!valid) throw new UserError(`not a date (use YYYY-MM-DD): ${text}`);
  return text;
}

export function addDays(date, days) {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

// Days from one date to another; negative when "to" is earlier.
export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}
