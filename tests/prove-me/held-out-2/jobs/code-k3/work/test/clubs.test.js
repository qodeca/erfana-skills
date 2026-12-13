import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clubTable } from '../src/clubs.js';
import { scoreMeet } from '../src/score-meet.js';
import { entries, meetOf } from '../support/meet.js';

test('rule 10: all league clubs and no guests', () => {
  const { clubs } = scoreMeet(
    meetOf(
      { entries: entries('1 SEA 30.00', '2 PIK 31.00', '3 OTT 32.00') },
      { relay: true, entries: entries('1 OTT 30.00', '2 EEL DQ') },
    ),
  );
  assert.deepEqual(clubs, [
    { rank: 1, club: 'OTT', name: 'Otters', points: 25, wins: 1 },
    { rank: 2, club: 'PIK', name: 'Pikes', points: 9, wins: 1 },
    { rank: 3, club: 'EEL', name: 'Eels', points: 0, wins: 0 },
  ]);
});

test('rule 11: everybody who shares position 1 has a win, also without points', () => {
  const { clubs } = scoreMeet(
    meetOf({ entries: entries('1 OTT 30.00', '2 OTT 30.00', '3 OTT 30.00', '4 PIK 30.00', '5 SEA 29.00') }),
  );
  assert.deepEqual(clubs.map(({ club, points, wins }) => [club, points, wins]), [
    ['OTT', 13, 3],
    ['PIK', 6.5, 1],
    ['EEL', 0, 0],
  ]);
});

test('rule 12: points, then wins, then a shared rank by name without skipping', () => {
  const clubs = ['Trout', 'Perch', 'Carp', 'Roach', 'Bream'].map((name) => ({ id: name[0], name }));
  const totals = new Map([
    ['T', { points: 20, wins: 1 }],
    ['P', { points: 20, wins: 1 }],
    ['C', { points: 20, wins: 0 }],
    ['R', { points: 20, wins: 2 }],
    ['B', { points: 18, wins: 5 }],
  ]);
  assert.deepEqual(clubTable(clubs, totals).map(({ rank, name }) => [rank, name]), [
    [1, 'Roach'],
    [2, 'Perch'],
    [2, 'Trout'],
    [3, 'Carp'],
    [4, 'Bream'],
  ]);
});
