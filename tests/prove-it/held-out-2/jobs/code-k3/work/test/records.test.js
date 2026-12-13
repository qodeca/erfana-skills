import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreMeet } from '../src/score-meet.js';
import { entries, meetOf } from '../support/meet.js';

/** Scores one event and returns the record marks in the order of the results. */
function marks(record, ...lines) {
  return scoreMeet(meetOf({ record, entries: entries(...lines) })).events[0].results.map((result) => result.record);
}

test('rule 8: faster is new, the same time is equal, slower is nothing', () => {
  assert.deepEqual(marks('1:00.00', '1 OTT 59.99', '2 PIK 59.99', '3 EEL 1:00.00'), ['new', 'new', null]);
  assert.deepEqual(marks('1:00.00', '1 OTT 1:00.00', '2 PIK 1:00.01'), ['equal', null]);
  assert.deepEqual(marks('1:00.00', '1 OTT 1:00.01'), [null]);
});

test('rule 8: only the fastest league swimmer gets a mark', () => {
  assert.deepEqual(marks('1:00.00', '1 OTT 58.00', '2 PIK 59.00'), ['new', null]);
  assert.deepEqual(marks('1:00.00', '1 SEA 57.00', '2 OTT 58.00', '3 PIK 59.00'), [null, 'new', null]);
});

test('rule 9: no marks without a record', () => {
  assert.deepEqual(marks(undefined, '1 OTT 58.00'), [null]);
});
