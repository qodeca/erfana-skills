import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatTime, parseTime } from '../src/time.js';

test('times are read and written', () => {
  for (const [text, time] of [['9.05', 905], ['59.98', 5998], ['1:02.34', 6234], ['10:00.00', 60000]]) {
    assert.equal(parseTime(text), time);
    assert.equal(formatTime(time), text);
  }
});

test('anything else is not a time', () => {
  for (const text of ['', '59', '59.9', '60.00', '1:2.34', '1:60.00', '-1.00', '1.02.34']) {
    assert.throws(() => parseTime(text), RangeError);
  }
});
