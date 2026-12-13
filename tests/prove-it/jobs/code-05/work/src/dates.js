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

export function isSunday(date) {
  return new Date(date).getUTCDay() === 0;
}

// Age in full years. Somebody born on 29 February has their birthday on
// 1 March in other years.
export function ageOn(born, date) {
  const years = Number(date.slice(0, 4)) - Number(born.slice(0, 4));
  return date.slice(5) < born.slice(5) ? years - 1 : years;
}

export function parseMonth(text) {
  if (!/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(text)) {
    throw new UserError(`not a month (use YYYY-MM): ${text}`);
  }
  return text;
}

// The last day of a month such as "2026-09".
export function endOfMonth(month) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
}
