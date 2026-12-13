import { formatTime } from './clock.js';
import { toCsv } from './csv.js';

const COLUMNS = ['place', 'bib', 'name', 'club', 'category', 'categoryPlace', 'time', 'gap', 'status'];

// Read by the web site: women, men, then everybody without a time.
export function csvReport({ lists, others }) {
  const time = (value) => (value === null ? '' : formatTime(value));
  const records = [...lists.F, ...lists.M, ...others].map((row) => (
    { ...row, time: time(row.time), gap: time(row.gap) }
  ));
  return toCsv(COLUMNS, records);
}
