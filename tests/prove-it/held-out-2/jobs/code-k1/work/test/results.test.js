import test from 'node:test';
import assert from 'node:assert/strict';
import { importResults } from '../src/results.js';

const HEADER = 'event,round,swimmer,result\n';

function meet() {
  return {
    name: 'Harbour Cup',
    events: [
      { number: 1, name: '100 free women', finals: true },
      { number: 2, name: '400 free women', finals: false },
    ],
    swimmers: [
      { number: 1, name: 'Ana Kos', club: 'Delfin', exhibition: false },
      { number: 2, name: 'Eva Ruud', club: 'Skjold', exhibition: false },
    ],
    entries: [
      { event: 1, swimmer: 1, time: 5831 },
      { event: 1, swimmer: 2, time: null },
      { event: 2, swimmer: 1, time: null },
    ],
  };
}

test('times and other results are stored', () => {
  const m = meet();
  assert.equal(importResults(m, `${HEADER}1,prelim,1,58.319\n1,prelim,2,DQ\n2,final,1,4:31.02\n`), 3);
  assert.deepEqual(m.results, [
    { event: 1, round: 'prelim', swimmer: 1, time: 5831 },
    { event: 1, round: 'prelim', swimmer: 2, status: 'DQ' },
    { event: 2, round: 'final', swimmer: 1, time: 27102 },
  ]);
});

test('a later result takes the place of the earlier one', () => {
  const m = meet();
  importResults(m, `${HEADER}1,prelim,1,58.31\n1,prelim,2,59.00\n`);
  importResults(m, `${HEADER}1,prelim,1,DQ\n`);
  assert.deepEqual(m.results, [
    { event: 1, round: 'prelim', swimmer: 2, time: 5900 },
    { event: 1, round: 'prelim', swimmer: 1, status: 'DQ' },
  ]);
});

test('all bad lines are listed and nothing is imported', () => {
  const m = meet();
  const rows = [
    '1,prelim,1,58.31',
    '9,prelim,1,58.31',
    '1,semi,1,58.31',
    '2,final,2,58.31',
    '2,prelim,1,58.31',
    '1,prelim,2,fast',
    '1,prelim,1,58.40',
    '1,final,1,58.40',
  ];
  assert.throws(() => importResults(m, HEADER + rows.join('\n')), {
    message: [
      'nothing imported',
      'line 3: unknown event 9',
      'line 4: unknown round semi',
      'line 5: swimmer 2 is not entered in event 2',
      'line 6: event 2 is swum once, as a final',
      'line 7: bad result fast',
      'line 8: second result for swimmer 1',
      'line 9: swimmer 1 is not in a final of event 1',
    ].join('\n'),
  });
  assert.equal(m.results, undefined);
});

test('prelims are closed after the draw', () => {
  const m = meet();
  m.finals = [{ event: 1, final: 'A', lanes: [{ lane: 4, swimmer: 1, time: 5831 }] }];
  assert.throws(() => importResults(m, `${HEADER}1,prelim,1,58.00`), /the finals of event 1 are drawn/);
  assert.equal(importResults(m, `${HEADER}1,final,1,58.00`), 1);
});
