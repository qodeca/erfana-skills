import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../src/cli.js';

const HEADERS = {
  choirs: 'id,name,town,category,singers',
  judges: 'id,name',
  conflicts: 'judge,choir',
  scores: 'choir,judge,intonation,rhythm,expression',
  penalties: 'choir,reason,points',
  votes: 'ticket,choir',
};

// Writes a festival folder. Each file is a list of lines without the header;
// null leaves the file out. Files that are not given have only a header,
// apart from judges, where J1 to J3 are used.
export function festival(t, files) {
  const folder = mkdtempSync(join(tmpdir(), 'festival-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(folder, { recursive: true });
  const all = { judges: judges(3), ...files };
  for (const [name, header] of Object.entries(HEADERS)) {
    if (all[name] === null) continue;
    writeFileSync(join(folder, `${name}.csv`), `${[header, ...(all[name] ?? [])].join('\n')}\n`);
  }
  return folder;
}

export function judges(count) {
  return Array.from({ length: count }, (_, i) => `J${i + 1},Judge Name ${i + 1}`);
}

// Scores of one choir from J1, J2 and so on; each is [intonation, rhythm, expression].
export function scores(choir, ...lists) {
  return lists.map((parts, i) => `${choir},J${i + 1},${parts.join(',')}`);
}

// The same three parts from each of "count" judges.
export function flat(choir, parts, count = 3) {
  return scores(choir, ...Array(count).fill(parts));
}

export function run(...args) {
  const out = [];
  const err = [];
  const code = main(args, { out: (text) => out.push(text), err: (text) => err.push(text) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}
