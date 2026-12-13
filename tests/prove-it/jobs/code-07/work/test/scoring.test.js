import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, format, fraction } from '../src/fraction.js';
import { diplomaFor, scoreChoir } from '../src/scoring.js';

// A choir with one [intonation, rhythm, expression] in points for each judge.
function scored(lists, { penalties = [], conflicts = [] } = {}) {
  const judges = new Map(lists.map((_, i) => [`J${i + 1}`, { id: `J${i + 1}`, number: i + 1 }]));
  const scores = new Map(lists.map(([intonation, rhythm, expression], i) => [
    `J${i + 1}`, { intonation: 2 * intonation, rhythm: 2 * rhythm, expression: 2 * expression },
  ]));
  return scoreChoir({
    id: 'C1',
    scores,
    conflicts: new Set(conflicts),
    penalties: penalties.map((points) => ({ reason: 'late', halves: 2 * points })),
  }, judges);
}

const dropped = (choir) => choir.totals.filter((x) => !x.counts).map((x) => x.number);

test('with 3 or 4 judges all totals count', () => {
  const choir = scored([[20, 20, 20], [10, 10, 10], [10, 10, 11], [0, 0, 0]]);
  assert.deepEqual(dropped(choir), []);
  assert.equal(format(choir.score), '30.25');
});

test('with 5 judges the highest and the lowest do not count', () => {
  const choir = scored([[10, 10, 10], [20, 20, 20], [0, 0, 0], [11, 10, 10], [12, 10, 10]]);
  assert.deepEqual(dropped(choir), [2, 3]);
  assert.equal(format(choir.score), '31.00');
  assert.equal(format(choir.intonation), '11.00');
});

test('of equal totals the first judge in the list is taken away', () => {
  assert.deepEqual(dropped(scored([[1, 1, 1], [9, 9, 9], [1, 1, 1], [9, 9, 9], [5, 5, 5]])), [1, 2]);
  assert.deepEqual(dropped(scored(Array(5).fill([7, 7, 7]))), [1, 2]);
});

test('judges with a conflict are not counted', () => {
  const lists = [[10, 10, 10], [20, 20, 20], [0, 0, 0], [11, 10, 10], [12, 10, 10]];
  const choir = scored(lists, { conflicts: ['J2'] });
  assert.deepEqual(dropped(choir), []);
  assert.deepEqual(choir.totals.map((x) => x.number), [1, 3, 4, 5]);
  assert.equal(format(choir.score), '23.25');
});

test('penalties are taken off the average, but not below 0', () => {
  const lists = Array(3).fill([10, 10, 10]);
  assert.equal(format(scored(lists, { penalties: [0.5, 2] }).score), '27.50');
  assert.equal(format(scored(lists, { penalties: [20, 20] }).score), '0.00');
});

test('scores are exact and only rounded for printing', () => {
  const choir = scored([[10, 10, 10], [10, 10, 10], [10, 10, 10.5]]);
  assert.deepEqual(choir.score, fraction(181, 6));
  assert.equal(format(choir.score), '30.17');
  assert.ok(compare(fraction(181, 6), fraction(3017, 100)) < 0);
  assert.equal(format(fraction(1, 200)), '0.01');
  assert.equal(format(fraction(403, 8)), '50.38');
});

test('limits for the diplomas', () => {
  const diplomas = [[50, 1], [299, 6], [42, 1], [251, 6], [33, 1], [197, 6]]
    .map(([num, den]) => diplomaFor(fraction(num, den)));
  assert.deepEqual(diplomas, ['gold', 'silver', 'silver', 'bronze', 'bronze', null]);
});
