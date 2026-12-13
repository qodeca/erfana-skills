import { formatTime } from './time.js';

const BOM = '﻿';
const HEADER = ['event', 'name', 'place', 'lane', 'swimmer', 'club', 'time', 'points', 'record'];

/** The results file, as described in docs/results-file.md. */
export function toCsv(result) {
  const rows = result.events.flatMap((event) =>
    event.results.map((entry) => [
      event.number,
      event.name,
      entry.place ?? entry.status,
      entry.lane,
      entry.swimmer,
      entry.clubName,
      entry.time === null ? '' : formatTime(entry.time),
      String(entry.points).replace('.', ','),
      entry.record ?? '',
    ]),
  );
  return BOM + [HEADER, ...rows].map((row) => `${row.map(quote).join(';')}\r\n`).join('');
}

function quote(field) {
  const text = String(field);
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
