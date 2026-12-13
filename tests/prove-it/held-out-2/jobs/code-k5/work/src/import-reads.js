import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClock } from './clock.js';
import { loadCourse } from './race.js';

const HEADER = 'box;seq;bib;point;time';

function readLines(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.trim() !== '');
}

// The reason why a line cannot go to reads.csv, or null.
function faultOf(line, points) {
  const fields = line.split(';').map((field) => field.trim());
  if (fields.length !== 5) return 'not five fields';
  const [, , bib, point, time] = fields;
  if (!/^\d+$/.test(bib)) return 'bib is not a number';
  if (!points.has(point)) return 'unknown point';
  try {
    parseClock(time);
  } catch {
    return 'time cannot be read';
  }
  return null;
}

// The box numbers its reads, which tells us whether we have one already.
function readKey(line) {
  const [box, seq] = line.split(';').map((field) => field.trim());
  return `${box}/${seq}`;
}

// Adds lines at the end, also when the last one there has no line break.
function append(file, lines) {
  if (lines.length === 0) return;
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const gap = text === '' || text.endsWith('\n') ? '' : '\n';
  appendFileSync(file, `${gap}${lines.join('\n')}\n`);
}

// Adds what a timing box has recorded to reads.csv of the race folder, and what
// cannot be used to rejected.csv. Returns how many lines went where; a bad line
// from an earlier import is counted as rejected again but not written again.
export function importReads(folder, boxFile) {
  const [header, ...lines] = readFileSync(boxFile, 'utf8').split(/\r?\n/);
  if (header.trim() !== HEADER) throw new Error(`${boxFile} does not begin with ${HEADER}`);

  const points = new Set(loadCourse(folder).map((step) => step.point));
  const readsFile = join(folder, 'reads.csv');
  const rejectedFile = join(folder, 'rejected.csv');
  const present = readLines(readsFile);
  const keys = new Set(present.slice(1).map(readKey));
  const bad = new Set(readLines(rejectedFile));

  const added = [];
  const newBad = [];
  let known = 0;
  let rejected = 0;
  for (const line of lines) {
    if (line.trim() === '') continue;
    const fault = faultOf(line, points);
    if (fault) {
      const entry = `${fault};${line}`;
      rejected += 1;
      if (!bad.has(entry)) newBad.push(entry);
      bad.add(entry);
    } else if (keys.has(readKey(line))) {
      known += 1;
    } else {
      keys.add(readKey(line));
      added.push(line);
    }
  }

  append(rejectedFile, newBad);
  append(readsFile, present.length === 0 ? [HEADER, ...added] : added);
  return { added: added.length, known, rejected };
}
