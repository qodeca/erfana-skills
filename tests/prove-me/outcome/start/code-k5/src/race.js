import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClock } from './clock.js';
import { readCsv } from './csv.js';
import { loadDecisions } from './decisions.js';

const AGE_GROUPS = [['V60', 60], ['V50', 50], ['V40', 40], ['SEN', 23], ['U23', 0]];

function ageGroup(age) {
  return AGE_GROUPS.find(([, from]) => age >= from)[0];
}

function loadSettings(file) {
  const { name, year, start, course, records = {} } = JSON.parse(readFileSync(file, 'utf8'));
  return {
    name,
    year,
    start: parseClock(start),
    course: course.map((step) => ({
      ...step,
      closes: step.closes === undefined ? null : parseClock(step.closes),
    })),
    records: Object.fromEntries(Object.entries(records).map(([sex, time]) => [sex, parseClock(time)])),
  };
}

function loadEntries(file, year, decisions) {
  const groups = new Map(
    decisions.filter((d) => d.kind === 'category').map((d) => [d.bib, d.value]),
  );
  return readCsv(file).map(({ bib, name, club, sex, born }) => {
    const number = Number(bib);
    const group = groups.get(number) ?? ageGroup(year - Number(born));
    return { bib: number, name, club, sex, category: `${sex}-${group}` };
  });
}

function loadReads(file, course) {
  const points = new Set(course.map((step) => step.point));
  return readCsv(file).map(({ line, bib, point, time }) => {
    if (!points.has(point)) throw new Error(`reads.csv line ${line}: unknown point ${point}`);
    try {
      return { bib: Number(bib), point, time: parseClock(time) };
    } catch (error) {
      throw new Error(`reads.csv line ${line}: ${error.message}`);
    }
  });
}

export function loadRace(folder) {
  const settings = loadSettings(join(folder, 'race.json'));
  const decisions = loadDecisions(join(folder, 'decisions.csv'));
  return {
    ...settings,
    decisions,
    entries: loadEntries(join(folder, 'entries.csv'), settings.year, decisions),
    reads: loadReads(join(folder, 'reads.csv'), settings.course),
  };
}
