import test from 'node:test';
import assert from 'node:assert/strict';
import { clubPoints } from '../src/points.js';
import { finalRanking } from '../src/ranking.js';
import { newRecords } from '../src/records.js';

// Each swim is [club, time or status]; swimmer numbers count from 1.
function swumOnce(swims) {
  return {
    name: 'Harbour Cup',
    events: [{ number: 1, name: '400 free women', finals: false }],
    swimmers: swims.map(([club], i) => ({ number: i + 1, name: `S${i + 1}`, club, exhibition: false })),
    entries: swims.map((_, i) => ({ event: 1, swimmer: i + 1, time: null })),
    results: swims.map(([, result], i) => ({
      event: 1, round: 'final', swimmer: i + 1, ...(typeof result === 'string' ? { status: result } : { time: result }),
    })),
  };
}

function withFinals(timesA, timesB) {
  const m = swumOnce([...timesA, ...timesB].map((time, i) => [`C${i + 1}`, time]));
  m.events[0].finals = true;
  const lanes = (from, count) => Array.from({ length: count }, (_, i) => ({ swimmer: from + i }));
  m.finals = [
    { event: 1, final: 'A', lanes: lanes(1, timesA.length) },
    { event: 1, final: 'B', lanes: lanes(timesA.length + 1, timesB.length) },
  ];
  return m;
}

const places = (m) => finalRanking(m, m.events[0]).map((s) => [s.swimmer, s.place]);
const points = (m) => Object.fromEntries(clubPoints(m).map((c) => [c.club, c.points]));

test('equal times share a place and the next place is left out', () => {
  const m = swumOnce([['A', 6000], ['B', 6100], ['C', 6100], ['D', 6200], ['E', 'DQ']]);
  assert.deepEqual(places(m), [[1, 1], [2, 2], [3, 2], [4, 4]]);
  assert.deepEqual(points(m), { A: '20.0', B: '16.5', C: '16.5', D: '15.0', E: '0.0' });
});

test('the B final starts at place 9, whatever the times are', () => {
  const m = withFinals([6000, 6010, 6020, 6030, 6040, 6050, 6060, 'DQ'], [5900, 6015]);
  assert.deepEqual(places(m).slice(6), [[7, 7], [9, 9], [10, 10]]);
  const { C1, C7, C8, C9, C10 } = points(m);
  assert.deepEqual([C1, C7, C8, C9, C10], ['20.0', '12.0', '0.0', '9.0', '7.0']);
});

test('a share is cut to one decimal', () => {
  const m = swumOnce([['A', 6000], ['B', 6000], ['C', 6000]]);
  assert.deepEqual(points(m), { A: '17.6', B: '17.6', C: '17.6' });
});

test('two swimmers of a club score, and the rest is not passed on', () => {
  const m = swumOnce([['A', 6000], ['A', 6001], ['A', 6002], ['B', 6002], ['B', 6004]]);
  assert.deepEqual(clubPoints(m), [
    { club: 'A', points: '37.0' },
    { club: 'B', points: '29.5' },
  ]);
});

test('places after the sixteenth give nothing', () => {
  const m = swumOnce(Array.from({ length: 17 }, (_, i) => [`C${i + 1}`, 6000 + Math.min(i, 15)]));
  const { C15, C16, C17 } = points(m);
  assert.deepEqual([C15, C16, C17], ['2.0', '0.5', '0.5']);
});

test('records are found in every round', () => {
  for (const round of ['prelim', 'swimoff', 'final']) {
    const m = swumOnce([['A', 6000], ['B', 6100]]);
    m.results[0].round = round;
    assert.equal(
      newRecords(m, { '400 free women': { time: '1:00.01', name: 'Ida Moe' } }),
      '400 free women: 1:00.00 S1 (A), was 1:00.01 Ida Moe',
    );
  }
});

test('an equal time is not a record, and two swimmers can share a new one', () => {
  const m = swumOnce([['A', 6000], ['B', 6000]]);
  m.results.push({ event: 1, round: 'prelim', swimmer: 1, time: 6000 });
  assert.equal(newRecords(m, { '400 free women': { time: '1:00.00', name: 'Ida Moe' } }), 'no new records');
  assert.equal(newRecords(m, {}), [
    '400 free women: 1:00.00 S1 (A), first record',
    '400 free women: 1:00.00 S2 (B), first record',
  ].join('\n'));
});
