import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { festival, flat, judges, run } from './helpers.js';

const CHOIRS = ['C1,Ekko,Nesodd,youth,20', 'C2,Vesper,Tromvik,adult,30'];

test('good data', (t) => {
  const folder = festival(t, {
    choirs: CHOIRS,
    scores: ['C1,J1,0,20,17.5', '', 'C1,J2,"17,5",0,20', 'C1,J3,1,2,3'],
    penalties: ['C1,late,0.5'],
    votes: ['T1,C2'],
  });
  assert.deepEqual(run('check', folder), { code: 0, out: 'no mistakes: 2 choirs, 3 judges', err: '' });
  assert.equal(existsSync(join(folder, 'out')), false);
});

test('the example in the repository has no mistakes', () => {
  const { code, err } = run('check', fileURLToPath(new URL('../festival', import.meta.url)));
  assert.equal(code, 0);
  assert.match(err, /^note: scores\.csv, line 58: .*J5.*C10/);
});

test('every mistake is named with file and line', (t) => {
  const folder = festival(t, {
    choirs: [
      ...CHOIRS,
      'C1,Twice,Lia,adult,9',
      'C3,Wrong category,Lia,men,9',
      'C4,Wrong number,Lia,adult,0',
      'C5,Too short,Lia,adult',
      'C6,"Open quote,Lia,adult,9',
      'C7,,Lia,adult,9',
      'c-8,Wrong id,Lia,adult,9',
    ],
    judges: [...judges(3), 'J3,Twice'],
    conflicts: ['J9,C1', 'J1,C9'],
    scores: [
      ...flat('C1', [10, 10, 10]),
      'C1,J1,10,10,10',
      'C2,J1,20.5,10,10',
      'C2,J2,10,10.3,10',
      'C2,J3,10,10,-1',
      'C9,J1,10,10,10',
      'C1,J9,10,10,10',
      'C1,J9,10,10,10,10',
    ],
    penalties: ['C1,zero,0', 'C9,unknown,1'],
    votes: ['T1,C9', ',C1'],
  });
  const { code, out, err } = run('results', folder);
  assert.equal(code, 2);
  assert.equal(out, '');
  assert.equal(existsSync(join(folder, 'out')), false);
  const places = err.split('\n').map((line) => line.slice(0, line.indexOf(':')));
  const expected = {
    choirs: [4, 5, 6, 7, 8, 9, 10],
    judges: [5],
    conflicts: [2, 3],
    scores: [5, 6, 7, 8, 9, 10, 11],
    penalties: [2, 3],
    votes: [2, 3],
  };
  assert.deepEqual(places, Object.entries(expected)
    .flatMap(([file, lines]) => lines.map((line) => `${file}.csv, line ${line}`)));
});

test('a missing file and a wrong header are mistakes', (t) => {
  const missing = run('check', festival(t, { choirs: CHOIRS, votes: null }));
  assert.equal(missing.code, 2);
  assert.match(missing.err, /^votes\.csv: the file is missing/);

  const folder = festival(t, { choirs: CHOIRS });
  writeFileSync(join(folder, 'votes.csv'), 'choir,ticket\nC1,T1\n');
  const wrong = run('check', folder);
  assert.equal(wrong.code, 2);
  assert.equal(wrong.err, 'votes.csv, line 1: the header must be ticket,choir');
});

test('a choir that sang needs scores from every judge without a conflict', (t) => {
  const folder = festival(t, {
    choirs: CHOIRS,
    judges: judges(4),
    conflicts: ['J4,C1'],
    scores: ['C1,J1,10,10,10', 'C1,J3,10,10,10'],
  });
  const { code, err } = run('check', folder);
  assert.equal(code, 2);
  assert.equal(err, 'scores.csv: the score of J2 for C1 is missing');
});

test('three judges must be left for each choir', (t) => {
  const folder = festival(t, { choirs: CHOIRS, conflicts: ['J1,C2'] });
  const { code, err } = run('check', folder);
  assert.equal(code, 2);
  assert.match(err, /only 2 judges without a conflict for C2/);
});

test('wrong usage', () => {
  for (const args of [[], ['check'], ['sing', 'festival'], ['check', 'a', 'b']]) {
    const { code, err } = run(...args);
    assert.equal(code, 1);
    assert.match(err, /^usage:/);
  }
});
