import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreMeet } from '../src/score-meet.js';
import { entries, meetOf } from '../support/meet.js';

test('a result has all fields', () => {
  const { events } = scoreMeet(
    meetOf({ number: 7, name: '100 m free', record: '58.10', entries: entries('4 OTT 1:02.34', '5 SEA DNS') }),
  );
  assert.deepEqual(events, [
    {
      number: 7,
      name: '100 m free',
      results: [
        {
          place: 1, status: null, lane: 4, swimmer: 'Swimmer 4', club: 'OTT', clubName: 'Otters',
          time: 6234, points: 9, record: null,
        },
        {
          place: null, status: 'DNS', lane: 5, swimmer: 'Swimmer 5', club: 'SEA', clubName: 'Seals',
          time: null, points: 0, record: null,
        },
      ],
    },
  ]);
});

test('events stay in the order of the meet', () => {
  const { events } = scoreMeet(meetOf({ number: 12, entries: [] }, { number: 3, entries: [] }));
  assert.deepEqual(events.map((event) => event.number), [12, 3]);
});

test('rules 1 and 2: shared places, skipped places, guests, and those without a place', () => {
  const { events } = scoreMeet(
    meetOf({
      entries: entries(
        '9 OTT DNS', '10 OTT DQ', '8 PIK 1:00.00', '2 PIK DNS', '7 SEA 59.98', '3 PIK DQ', '6 OTT 59.98', '5 EEL 9.99',
      ),
    }),
  );
  assert.deepEqual(
    events[0].results.map(({ place, status, lane }) => [place ?? status, lane]),
    [[1, 5], [2, 6], [2, 7], [4, 8], ['DQ', 3], ['DQ', 10], ['DNS', 2], ['DNS', 9]],
  );
});

test('the meet is not changed', () => {
  const meet = meetOf({ relay: true, record: '59.00', entries: entries('3 OTT 59.98', '2 SEA DQ', '1 PIK 58.00') });
  const copy = structuredClone(meet);
  scoreMeet(meet);
  assert.deepEqual(meet, copy);
});
