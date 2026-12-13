import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../src/csv.js';

test('fields, quotes and line numbers', () => {
  assert.deepEqual(parseCsv('a,b\n\n"x, ""y""", 2 \n"open,3\n'), [
    { line: 1, fields: ['a', 'b'] },
    { line: 3, fields: ['x, "y"', '2'] },
    { line: 4, fields: null },
  ]);
});
