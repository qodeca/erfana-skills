import test from 'node:test';
import assert from 'node:assert/strict';
import { heatSheet } from '../src/heat-sheet.js';

function meetWith(times) {
  return {
    name: 'Harbour Cup',
    events: [{ number: 1, name: '100 free women', finals: true }],
    swimmers: times.map((_, i) => ({ number: i + 1, name: `S${i + 1}`, club: 'Delfin', exhibition: i === 1 })),
    entries: times.map((time, i) => ({ event: 1, swimmer: i + 1, time })),
  };
}

test('one heat, best swimmer in lane 4, no time last', () => {
  assert.equal(heatSheet(meetWith([null, 6100, 5900])), [
    'Harbour Cup',
    '',
    'Event 1: 100 free women',
    'Heat 1 of 1',
    '  3  S1 (Delfin)  NT',
    '  4  S3 (Delfin)  59.00',
    '  5  S2 (Delfin) ex  1:01.00',
  ].join('\n'));
});

test('the fastest eight are in the last heat', () => {
  const sheet = heatSheet(meetWith([7000, 6000, 6001, 6002, 6003, 6004, 6005, 6006, 6007, 7100]));
  const [first, second] = sheet.split('Heat 2 of 2');
  assert.match(first, /4 {2}S1 .*\n {2}5 {2}S10 /);
  assert.match(second, /4 {2}S2 /);
});
