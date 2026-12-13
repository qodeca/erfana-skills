import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime } from '../src/clock.js';
import { makeFolder, readsFor, run } from './helpers.js';

const WAVES = { waves: [{ id: 'A', start: '09:00:00' }, { id: 'B', start: '09:20:00' }] };

test('waves: own gun, and closing times that move with it', (t) => {
  const { row } = run(makeFolder(t, {
    settings: WAVES,
    entries: ['1;Ada;;F;1990;;;', '2;Bea;;F;1990;B;;', '3;Cid;;M;1990;B;;', '4;Dan;;M;1990;A;;', '5;Eve;;F;1990;B;;'],
    reads: readsFor(
      [1, '09:00:05', '09:50:00', '10:30:05'],
      [2, '09:19:00', '10:20:00', '11:20:00'],
      [3, '09:20:03', '10:20:00.1', '11:00:00'],
      [4, '09:00:02', '09:59:00', '11:00:01'],
      [5, '09:20:03', '10:10:00', '11:20:00.1'],
    ),
  }));
  assert.equal(formatTime(row(1).time), '1:30:00');
  assert.equal(formatTime(row(2).time), '2:00:00');
  assert.deepEqual([3, 4, 5].map((bib) => [row(bib).status, row(bib).note]), [['OTL', 'Top'], ['OTL', 'Finish'], ['OTL', 'Finish']]);
});

test('waves: an unknown wave is a mistake in the file', (t) => {
  const folder = makeFolder(t, { settings: WAVES, entries: ['17;Ada;;F;1990;C;;'], reads: [] });
  assert.throws(() => run(folder), /bib 17 .*wave C/);
});

test('guests are in the list and in the numbers but change nothing for the others', (t) => {
  const entries = ['1;Ada;;F;1990;;yes;', '2;Bea;;F;1991;;;', '3;Cleo;;F;1992;;;', '4;Dora;;F;1993;;;', '5;Edda;;F;1994;;;', '6;Fay;;F;1995;;;'];
  const times = [
    [1, '09:00:00', '09:30:00', '10:00:00'], [2, '09:00:00', '09:30:00', '10:01:00'],
    [3, '09:00:00', '09:30:00', '10:02:00'], [4, '09:00:00', '09:30:00', '10:03:00'],
    [5, '09:00:00', '09:30:00', '10:04:00'], [6, '09:00:00', '09:30:00', '10:05:00'],
  ];
  const { lists, text, csv } = run(makeFolder(t, { entries, reads: readsFor(...times) }));
  assert.deepEqual(lists.F.map((r) => [r.bib, r.place, r.categoryPlace, r.gap]), [
    [1, null, null, null], [2, 1, 1, 0], [3, 2, 2, 60_000], [4, 3, 3, 120_000], [5, 4, 4, 180_000], [6, 5, 5, 240_000],
  ]);
  assert.match(text, /Entries 6, started 6, finished 6/);
  assert.match(text, /^ {3}- {6}1 {2}Ada +F-SEN +1:00:00$/m);
  assert.match(text, /Place 1: Bea\nPlace 2: Cleo\nPlace 3: Dora\nF-SEN: Edda\n/);
  assert.match(csv, /^;1;Ada;;F-SEN;;1:00:00;;OK$/m);
});

test('teams: best three with a woman, ties, and teams that are not complete', (t) => {
  const entries = [
    '1;Al;;M;1990;;;Reds', '2;Bo;;M;1990;;;Reds', '3;Cy;;M;1990;;;Reds', '4;Di;;F;1990;;;Reds',
    '5;Ed;;M;1990;;;Blues', '6;Flo;;F;1990;;;Blues', '7;Gus;;M;1990;;;Blues',
    '8;Hal;;M;1990;;;Zebras', '9;Ivy;;F;1990;;yes;Zebras', '10;Jo;;F;1990;;;Zebras',
    '11;Kai;;M;1990;;;Moles', '12;Lev;;M;1990;;;Moles', '13;Max;;M;1990;;;Moles',
    '14;Nia;;F;1990;;;',
  ];
  const finish = { 1: '10:00:00', 2: '10:01:00', 3: '10:02:00', 4: '10:10:00', 5: '10:03:00', 6: '10:03:00', 7: '10:05:00', 8: '10:06:00', 9: '10:06:30', 10: '10:07:00', 11: '10:08:00', 12: '10:09:00', 13: '10:09:30', 14: '10:20:00' };
  const { teams, text } = run(makeFolder(t, {
    entries,
    reads: readsFor(...Object.entries(finish).map(([bib, time]) => [bib, '09:00:00', '09:30:00', time])),
  }));
  // Reds and Blues both have 3:11:00; the slowest of the Blues is faster.
  assert.deepEqual(teams.map((team) => [team.place, team.name]), [[1, 'Blues'], [2, 'Reds'], [null, 'Moles'], [null, 'Zebras']]);
  const section = text.slice(text.indexOf('\nTeams\n'));
  assert.equal(section, [
    '', 'Teams', '-----',
    '   1  Blues   3:11:00  Ed, Flo, Gus',
    '   2  Reds    3:11:00  Al, Bo, Di',
    '   -  Moles   3 finished',
    '   -  Zebras  2 finished', '',
  ].join('\n'));
});

test('teams share a place when the slowest runner has the same time too', (t) => {
  const entries = ['1;Al;;M;1990;;;Reds', '2;Bo;;F;1990;;;Reds', '3;Cy;;M;1990;;;Reds', '4;Di;;F;1990;;;Blues', '5;Ed;;M;1990;;;Blues', '6;Fin;;M;1990;;;Blues', '7;Gil;;F;1990;;;Cats', '8;Hui;;F;1990;;;Cats', '9;Isa;;F;1990;;;Cats'];
  const minutes = ['00', '02', '04', '01', '01', '04', '20', '21', '22'];
  const { teams } = run(makeFolder(t, {
    entries,
    reads: readsFor(...minutes.map((m, i) => [i + 1, '09:00:00', '09:30:00', `10:${m}:00`])),
  }));
  assert.deepEqual(teams.map((team) => [team.place, team.name]), [[1, 'Blues'], [1, 'Reds'], [3, 'Cats']]);
});

test('withdrawn decisions have no effect and stay in the report', (t) => {
  const { row, text } = run(makeFolder(t, {
    entries: ['1;Ada;;F;1990;;;', '2;Bea;;F;1990;;;', '3;Cid;;M;1990;;;'],
    reads: readsFor(...[1, 2, 3].map((bib) => [bib, '09:00:00', '09:30:00', '10:00:00'])),
    decisions: [
      '1;1;penalty;60;short cut', '2;2;dsq;;no jacket', '3;3;credit;30;helped',
      '4;;withdraw;1;video seen', '5;;withdraw;2;jacket found', '6;;withdraw;5;wrong jacket',
    ],
  }));
  assert.equal(formatTime(row(1).time), '1:00:00');
  assert.equal(row(2).status, 'DSQ');
  assert.equal(formatTime(row(3).time), '0:59:30');
  assert.ok(text.endsWith([
    'Jury', '----',
    '1. Bib 1: penalty 60, short cut (withdrawn)',
    '2. Bib 2: dsq, no jacket',
    '3. Bib 3: credit 30, helped', '',
  ].join('\n')));
});

test('only an earlier decision can be withdrawn', (t) => {
  const folder = makeFolder(t, {
    entries: ['1;Ada;;F;1990;;;'], reads: [], decisions: ['1;;withdraw;2;typo', '2;1;dsq;;no jacket'],
  });
  assert.throws(() => run(folder), /decisions\.csv line 2: there is no earlier decision 2/);
});
