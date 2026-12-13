import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreMeet } from '../src/score-meet.js';
import { entries, meetOf } from '../support/meet.js';

const GOOD = entries('1 OTT 59.98');

function assertRefused(entry, reason) {
  const meet = meetOf({ entries: GOOD }, { number: 14, entries: [...GOOD, entry] });
  assert.throws(() => scoreMeet(meet), (error) => {
    assert.match(error.message, new RegExp(`^Event 14, lane ${entry.lane}: `));
    assert.match(error.message, reason);
    return true;
  });
}

test('mistakes in the entries are refused with event and lane', () => {
  const entry = { lane: 6, swimmer: 'Ida Holm', club: 'OTT' };
  assertRefused({ ...entry, club: 'OTR', time: '59.98' }, /no club "OTR"/);
  assertRefused({ ...entry, time: '59.98', status: 'DQ' }, /a time and a status/);
  assertRefused(entry, /no time and no status/);
  assertRefused({ ...entry, status: 'DNF' }, /"DNF" is not a status/);
  assertRefused({ ...entry, time: '1:60.00' }, /"1:60.00" is not a time/);
  assertRefused({ ...entry, lane: 1, time: '59.98' }, /used twice/);
});

test('the same lane in another event is fine', () => {
  assert.equal(scoreMeet(meetOf({ entries: GOOD }, { entries: GOOD })).events.length, 2);
});
