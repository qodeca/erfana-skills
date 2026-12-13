import test from 'node:test';
import assert from 'node:assert/strict';
import { drawFinals, scratch } from '../src/finals.js';

// Swimmer 1 swims times[0] in the prelims, and so on.
function meetWith(times) {
  return {
    name: 'Harbour Cup',
    events: [{ number: 1, name: '100 free women', finals: true }],
    swimmers: times.map((_, i) => ({ number: i + 1, name: `S${i + 1}`, club: 'Delfin', exhibition: false })),
    entries: times.map((_, i) => ({ event: 1, swimmer: i + 1, time: null })),
    results: times.map((time, i) => ({
      event: 1, round: 'prelim', swimmer: i + 1, ...(typeof time === 'string' ? { status: time } : { time }),
    })),
  };
}

const upTo = (count) => Array.from({ length: count }, (_, i) => 6000 + i);
const inFinal = (final) => final.lanes.map((l) => l.swimmer).sort((a, b) => a - b);
const swimOff = (swimmer, time) => ({ event: 1, round: 'swimoff', swimmer, time });

test('the best eight go to the A final and the next eight to the B final', () => {
  const m = meetWith(upTo(18));
  const [a, b] = drawFinals(m, '1');
  assert.deepEqual(a.lanes.map((l) => l.swimmer), [7, 5, 3, 1, 2, 4, 6, 8]);
  assert.deepEqual(inFinal(b), [9, 10, 11, 12, 13, 14, 15, 16]);
  assert.throws(() => drawFinals(m, '1'), /are drawn/);
  assert.throws(() => scratch(m, '1', '2'), /are drawn/);
});

test('eight swimmers or fewer have no B final', () => {
  assert.deepEqual(drawFinals(meetWith(upTo(8)), '1').map((f) => f.final), ['A']);
});

test('only swimmers with a time who are not exhibition are drawn', () => {
  const m = meetWith([6000, 'DQ', 6002, 'DNS', 6004]);
  m.swimmers[2].exhibition = true;
  assert.deepEqual(inFinal(drawFinals(m, '1')[0]), [1, 5]);
});

test('scratched swimmers make room for the next ones', () => {
  const m = meetWith(upTo(10));
  scratch(m, '1', '3');
  assert.throws(() => scratch(m, '1', '3'), /already scratched/);
  const [a, b] = drawFinals(m, '1');
  assert.deepEqual(inFinal(a), [1, 2, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(inFinal(b), [10]);
});

test('equal times over the line need a swim-off', () => {
  const m = meetWith([...upTo(7), 6100, 6100, 6100, 6200]);
  assert.throws(() => drawFinals(m, '1'), { message: 'swim-off needed: S8 (8), S9 (9), S10 (10)' });
  assert.equal(m.finals, undefined);

  m.results.push(swimOff(8, 6150), swimOff(9, 6090), { event: 1, round: 'swimoff', swimmer: 10, status: 'DQ' });
  const [a, b] = drawFinals(m, '1');
  assert.deepEqual(inFinal(a), [1, 2, 3, 4, 5, 6, 7, 9]);
  assert.deepEqual(b.lanes.map((l) => l.swimmer), [11, 8, 10]);
});

test('the line after the sixteenth swimmer counts as well', () => {
  const m = meetWith([...upTo(15), 6100, 6100]);
  assert.throws(() => drawFinals(m, '1'), /swim-off needed: S16 \(16\), S17 \(17\)/);
});

test('equal times inside a final need no swim-off', () => {
  const m = meetWith([6000, 6000, 6002, 6003, 6004, 6005, 6100, 6100, 6200]);
  const [a] = drawFinals(m, '1');
  assert.deepEqual(a.lanes.slice(3, 5).map((l) => l.swimmer), [1, 2]);
});

test('the draw waits for all prelim results', () => {
  const m = meetWith(upTo(4));
  m.results.splice(1, 1);
  assert.throws(() => drawFinals(m, '1'), /no prelim result for swimmer 2/);
});
