import test from 'node:test';
import assert from 'node:assert/strict';
import { parseClock } from '../src/clock.js';
import { findPassages, followCourse } from '../src/passages.js';

const at = parseClock;
const read = (point, time) => ({ point, time: at(time) });
const course = ['start', 'quarry', 'cairn', 'quarry', 'finish'].map((point) => ({ point }));

test('reads less than 60 seconds after the first one are the same passage', () => {
  const passages = findPassages([
    read('quarry', '09:30:59.9'), read('quarry', '09:30:00'), read('quarry', '09:31:00'),
  ]);
  assert.deepEqual(passages.get('quarry'), [at('09:30:00'), at('09:31:00')]);
});

test('a point that comes twice gets the first and the second passage', () => {
  const passages = findPassages([
    read('start', '09:00:04'), read('quarry', '09:30:00'), read('cairn', '10:00:00'),
    read('quarry', '10:20:00'), read('quarry', '10:45:00'), read('finish', '11:00:00'),
  ]);
  assert.deepEqual(
    followCourse(course, passages, at('09:00:00')),
    ['09:00:04', '09:30:00', '10:00:00', '10:20:00', '11:00:00'].map(at),
  );
});

test('the last time on the start mat counts, but not before the gun', () => {
  const gun = at('09:00:00');
  const start = (...times) => followCourse(course, findPassages(times.map((t) => read('start', t))), gun)[0];
  assert.equal(start('08:51:10', '08:57:30', '09:00:12.5'), at('09:00:12.5'));
  assert.equal(start('08:51:10', '08:59:58'), gun);
  assert.equal(start(), gun);
});
