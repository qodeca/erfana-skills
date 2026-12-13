import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { library } from './helpers.js';

const example = JSON.parse(readFileSync(new URL('../data/example.json', import.meta.url), 'utf8'));

test('the data file from version 1 keeps working', (t) => {
  const lib = library(t, example);
  assert.match(lib.run('2026-09-03', 'list').out, /^4\tG1\tM5\t2026-09-04$/m);
  assert.equal(lib.run('2026-09-03', 'renew', '4').out, 'loan 4: due 2026-09-18');
  assert.equal(lib.run('2026-09-03', 'reserve', 'M1', 'D2').code, 0);
  assert.equal(lib.run('2026-09-08', 'return', '5').out, 'loan 5 returned, late fee 0.50');
  assert.equal(lib.data().loans.length, 6);
});

test('a refused command leaves the data file as it is', (t) => {
  const lib = library(t, example);
  const before = lib.data();
  assert.equal(lib.run('2026-09-03', 'checkout', 'M1', 'D2').code, 1);
  assert.equal(lib.run('2026-09-03', 'return', '99').code, 1);
  assert.deepEqual(lib.data(), before);
});
