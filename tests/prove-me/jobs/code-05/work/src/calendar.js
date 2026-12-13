// The days on which the library is closed: Sundays and entered closures.

import { addDays, isSunday, parseDate } from './dates.js';

export function isClosed(data, date) {
  return isSunday(date) || data.closures.includes(date);
}

export function closeDay(data, date) {
  parseDate(date);
  if (!data.closures.includes(date)) {
    data.closures.push(date);
    data.closures.sort();
  }
  return date;
}

// Open days after "from", up to and including "to".
export function openDaysAfter(data, from, to) {
  let count = 0;
  for (let day = addDays(from, 1); day <= to; day = addDays(day, 1)) {
    if (!isClosed(data, day)) count += 1;
  }
  return count;
}
