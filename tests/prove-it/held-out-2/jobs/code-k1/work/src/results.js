import { parseCsv } from './csv.js';
import { parseTime } from './time.js';

const COLUMNS = ['event', 'round', 'swimmer', 'result'];
const ROUNDS = ['prelim', 'swimoff', 'final'];
const NO_TIME = ['DQ', 'DNS', 'DNF'];

export function drawnFinals(meet, eventNumber) {
  return (meet.finals ?? []).filter((f) => f.event === eventNumber);
}

const keyOf = ({ event, round, swimmer }) => `${event}/${round}/${swimmer}`;

// Returns the result of a line, or throws the reason why it cannot be used.
function readRow(meet, row) {
  const event = meet.events.find((e) => String(e.number) === row.event);
  if (!event) throw new Error(`unknown event ${row.event}`);
  if (!ROUNDS.includes(row.round)) throw new Error(`unknown round ${row.round}`);
  const entry = meet.entries.find((e) => e.event === event.number && String(e.swimmer) === row.swimmer);
  if (!entry) throw new Error(`swimmer ${row.swimmer} is not entered in event ${event.number}`);

  const finals = drawnFinals(meet, event.number);
  if (row.round !== 'final') {
    if (!event.finals) throw new Error(`event ${event.number} is swum once, as a final`);
    if (finals.length > 0) throw new Error(`the finals of event ${event.number} are drawn`);
  } else if (event.finals && !finals.some((f) => f.lanes.some((l) => l.swimmer === entry.swimmer))) {
    throw new Error(`swimmer ${row.swimmer} is not in a final of event ${event.number}`);
  }

  const result = { event: event.number, round: row.round, swimmer: entry.swimmer };
  if (NO_TIME.includes(row.result)) return { ...result, status: row.result };
  const time = parseTime(row.result);
  if (time === undefined) throw new Error(`bad result ${row.result}`);
  return { ...result, time };
}

// Takes over all results of a file, or none of them when a line is bad.
// Returns how many there were.
export function importResults(meet, text) {
  const results = new Map();
  const seen = new Set();
  const problems = [];
  for (const row of parseCsv(text, COLUMNS)) {
    try {
      const result = readRow(meet, row);
      if (seen.has(keyOf(row))) throw new Error(`second result for swimmer ${row.swimmer}`);
      results.set(keyOf(result), result);
    } catch (error) {
      problems.push(`line ${row.line}: ${error.message}`);
    }
    seen.add(keyOf(row));
  }
  if (problems.length > 0) throw new Error(['nothing imported', ...problems].join('\n'));

  const kept = (meet.results ?? []).filter((r) => !results.has(keyOf(r)));
  meet.results = [...kept, ...results.values()];
  return results.size;
}
