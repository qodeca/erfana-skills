import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreMeet } from '../src/score-meet.js';
import { entries, meetOf } from '../support/meet.js';

/** Scores one event and returns the points in the order of the results. */
function points(event) {
  return scoreMeet(meetOf(event)).events[0].results.map((result) => result.points);
}

test('rule 3: points for positions 1 to 8', () => {
  const clubs = Array.from({ length: 9 }, (_, i) => ({ id: `C${i}`, name: `Club ${i}` }));
  const all = clubs.map((club, i) => ({ lane: i, swimmer: 'x', club: club.id, time: `3${i}.00` }));
  const { events } = scoreMeet({ clubs, events: [{ number: 1, name: 'Race', entries: all }] });
  assert.deepEqual(events[0].results.map((result) => result.points), [9, 7, 6, 5, 4, 3, 2, 1, 0]);
});

test('rule 4: guests do not score and take no points away', () => {
  assert.deepEqual(
    points({ entries: entries('1 SEA 30.00', '2 OTT 31.00', '3 SEA 32.00', '4 PIK 32.00', '5 EEL 33.00') }),
    [0, 9, 0, 7, 6],
  );
});

test('rule 5: equal times share, rounded down to a half point', () => {
  assert.deepEqual(points({ entries: entries('1 OTT 30.00', '2 PIK 31.00', '3 EEL 31.00') }), [9, 6.5, 6.5]);
  // 9 + 7 + 6 + 5 = 27, a quarter of that is 6.75
  assert.deepEqual(
    points({ entries: entries('1 OTT 30.00', '2 PIK 30.00', '3 EEL 30.00', '4 OTT 30.00', '5 PIK 31.00') }),
    [6.5, 6.5, 6.5, 6.5, 4],
  );
});

test('rule 6: the third swimmer of a club fills the position without points', () => {
  assert.deepEqual(
    points({ entries: entries('1 OTT 30.00', '2 OTT 31.00', '3 OTT 32.00', '4 PIK 33.00') }),
    [9, 7, 0, 5],
  );
});

test('rule 6: in a group with equal times the share is worked out first', () => {
  assert.deepEqual(
    points({ entries: entries('4 OTT 31.00', '1 OTT 30.00', '3 PIK 31.00', '2 OTT 31.00') }),
    [9, 6, 6, 0],
  );
});

test('rule 7: a relay counts double after rounding', () => {
  assert.deepEqual(
    points({ relay: true, entries: entries('1 OTT 30.00', '2 PIK 30.00', '3 EEL 30.00', '4 OTT 30.00', '5 PIK 31.00') }),
    [13, 13, 13, 13, 8],
  );
});
