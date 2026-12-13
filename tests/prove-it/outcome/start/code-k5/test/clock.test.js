import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, parseClock, wholeSeconds } from '../src/clock.js';

test('parseClock reads times of day with and without a fraction', () => {
  assert.equal(parseClock('09:00:00'), 32_400_000);
  assert.equal(parseClock('9:00:01.5'), 32_401_500);
  assert.equal(parseClock('09:00:01.025'), 32_401_025);
  assert.throws(() => parseClock('9.15'), /not a time: 9\.15/);
});

test('times are cut to whole seconds', () => {
  assert.equal(wholeSeconds(59_999), 59);
  assert.equal(formatTime(9_067_900), '2:31:07');
});
