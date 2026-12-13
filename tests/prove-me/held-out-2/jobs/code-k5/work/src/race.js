import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClock } from './clock.js';
import { readCsv } from './csv.js';
import { loadDecisions } from './decisions.js';

const SETTINGS = 'race.json';
const AGE_GROUPS = [['V60', 60], ['V50', 50], ['V40', 40], ['SEN', 23], ['U23', 0]];

function ageGroup(age) {
  return AGE_GROUPS.find(([, from]) => age >= from)[0];
}

function loadSettings(file) {
  const {
    name, year, start, waves = [], course, records = {},
  } = JSON.parse(readFileSync(file, 'utf8'));
  return {
    name,
    year,
    start: parseClock(start),
    waves: new Map(waves.map((wave) => [String(wave.id), parseClock(wave.start)])),
    course: course.map((step) => ({
      ...step,
      closes: step.closes === undefined ? null : parseClock(step.closes),
    })),
    records: Object.fromEntries(Object.entries(records).map(([sex, time]) => [sex, parseClock(time)])),
  };
}

// The gun of the runner's own wave.
function gunFor({ bib, wave }, { start, waves }) {
  if (!wave) return start;
  if (!waves.has(wave)) throw new Error(`entries.csv: bib ${bib} has the unknown wave ${wave}`);
  return waves.get(wave);
}

function loadEntries(file, settings, decisions) {
  const groups = new Map(
    decisions.filter((d) => d.kind === 'category').map((d) => [d.bib, d.value]),
  );
  return readCsv(file).map((entry) => {
    const { name, club, sex, team = '' } = entry;
    const bib = Number(entry.bib);
    const group = groups.get(bib) ?? ageGroup(settings.year - Number(entry.born));
    return {
      bib,
      name,
      club,
      sex,
      category: `${sex}-${group}`,
      gun: gunFor(entry, settings),
      guest: entry.guest === 'yes',
      team,
    };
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

export function loadCourse(folder) {
  return loadSettings(join(folder, SETTINGS)).course;
}

export function loadRace(folder) {
  const settings = loadSettings(join(folder, SETTINGS));
  const decisions = loadDecisions(join(folder, 'decisions.csv'));
  return {
    ...settings,
    decisions,
    entries: loadEntries(join(folder, 'entries.csv'), settings, decisions),
    reads: loadReads(join(folder, 'reads.csv'), settings.course),
  };
}
