import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFestival } from '../src/load.js';
import { rankFestival } from '../src/ranking.js';
import { festival, flat } from './helpers.js';

function rank(t, files) {
  const data = loadFestival(festival(t, files));
  assert.deepEqual(data.mistakes, []);
  return rankFestival(data);
}

const choir = (id, category = 'adult', singers = 20) => `${id},Choir ${id},Lydvik,${category},${singers}`;
const ids = (choirs) => choirs.map((c) => c.id);

test('places: score, then intonation, then a shared place', (t) => {
  const { categories } = rank(t, {
    choirs: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((id) => choir(id)),
    scores: [
      ...flat('C1', [10, 10, 10]),
      ...flat('C2', [12, 9, 9]),
      ...flat('C3', [11, 10, 9]),
      ...flat('C4', [11, 9, 10]),
      ...flat('C6', [15, 15, 15]),
    ],
  });
  const adult = categories.find((c) => c.name === 'adult');
  assert.deepEqual(adult.ranked.map((c) => [c.place, c.id]),
    [[1, 'C6'], [2, 'C2'], [3, 'C3'], [3, 'C4'], [5, 'C1']]);
  assert.deepEqual(ids(adult.absent), ['C5']);
});

test('places are given within each category', (t) => {
  const { categories } = rank(t, {
    choirs: [choir('C1', 'seniors'), choir('C2', 'children'), choir('C3', 'youth')],
    scores: [...flat('C1', [9, 9, 9]), ...flat('C2', [8, 8, 8]), ...flat('C3', [7, 7, 7])],
  });
  assert.deepEqual(categories.map((c) => [c.name, ...c.ranked.map((x) => x.place)]),
    [['children', 1], ['youth', 1], ['adult'], ['seniors', 1]]);
});

test('the Grand Prix is not for children or fewer than 8 singers', (t) => {
  const { grandPrix } = rank(t, {
    choirs: [choir('C1', 'children'), choir('C2', 'adult', 7), choir('C3', 'youth', 8), choir('C4')],
    scores: [
      ...flat('C1', [20, 20, 20]), ...flat('C2', [19, 19, 19]),
      ...flat('C3', [18, 18, 18]), ...flat('C4', [17, 17, 17]),
    ],
  });
  assert.deepEqual(ids(grandPrix), ['C3']);
});

test('the Grand Prix needs gold', (t) => {
  const below = rank(t, { choirs: [choir('C1')], scores: flat('C1', [16, 16, 17.5]) });
  assert.deepEqual(below.grandPrix, []);
  const gold = rank(t, { choirs: [choir('C1')], scores: flat('C1', [16, 16, 18]) });
  assert.deepEqual(ids(gold.grandPrix), ['C1']);
});

test('equal choirs: intonation decides about the Grand Prix, or they share it', (t) => {
  const { grandPrix } = rank(t, {
    choirs: [choir('C1'), choir('C2', 'youth'), choir('C3', 'seniors')],
    scores: [...flat('C1', [18, 18, 18]), ...flat('C2', [19, 17, 18]), ...flat('C3', [19, 18, 17])],
  });
  assert.deepEqual(ids(grandPrix), ['C2', 'C3']);
});

test('audience prize: the first vote of each ticket counts', (t) => {
  const { audiencePrize } = rank(t, {
    choirs: [choir('C1'), choir('C2'), choir('C3')],
    scores: [...flat('C1', [9, 9, 9]), ...flat('C2', [9, 9, 9])],
    // C3 did not sing. T5 is used up by the vote for C3.
    votes: ['T1,C1', 'T1,C2', 'T2,C2', 'T3,C1', 'T3,C1', 'T4,C3', 'T5,C3', 'T5,C2', 'T6,C3'],
  });
  assert.deepEqual(ids(audiencePrize), ['C1']);
});

test('audience prize: shared, or not awarded without votes', (t) => {
  const files = { choirs: [choir('C2'), choir('C1')], scores: [...flat('C1', [9, 9, 9]), ...flat('C2', [9, 9, 9])] };
  assert.deepEqual(ids(rank(t, { ...files, votes: ['T1,C2', 'T2,C1'] }).audiencePrize), ['C1', 'C2']);
  assert.deepEqual(rank(t, files).audiencePrize, []);
});
