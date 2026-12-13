import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadRace } from '../src/race.js';
import { textReport } from '../src/report-text.js';
import { csvReport } from '../src/report-csv.js';
import { computeResults } from '../src/results.js';

export const SETTINGS = {
  name: 'Test race',
  year: 2026,
  start: '09:00:00',
  course: [
    { point: 'start', name: 'Start' },
    { point: 'top', name: 'Top', closes: '10:00:00' },
    { point: 'finish', name: 'Finish', closes: '11:00:00' },
  ],
};

// Makes a race folder that is removed after the test.
export function makeFolder(t, { settings = {}, entries, reads, decisions }) {
  const folder = mkdtempSync(join(tmpdir(), 'race-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const write = (name, lines) => writeFileSync(join(folder, name), `${lines.join('\n')}\n`);
  write('race.json', [JSON.stringify({ ...SETTINGS, ...settings })]);
  if (entries) write('entries.csv', ['bib;name;club;sex;born;wave;guest;team', ...entries]);
  if (reads) write('reads.csv', ['box;seq;bib;point;time', ...reads]);
  if (decisions) write('decisions.csv', ['nr;bib;kind;value;reason', ...decisions]);
  return folder;
}

// Reads for [bib, start, top, finish]; a time that is missing gives no read.
export function readsFor(...runners) {
  const points = ['start', 'top', 'finish'];
  return runners.flatMap(([bib, ...times], i) => times.flatMap((time, p) => (
    time ? [`${p + 1};${i + 1};${bib};${points[p]};${time}`] : []
  )));
}

export function run(folder) {
  const race = loadRace(folder);
  const results = computeResults(race);
  const rows = [...results.lists.F, ...results.lists.M, ...results.others];
  return {
    ...results,
    row: (bib) => rows.find((row) => row.bib === bib),
    text: textReport(race, results),
    csv: csvReport(results),
  };
}
