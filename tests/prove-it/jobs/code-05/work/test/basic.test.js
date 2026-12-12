import test from 'node:test';
import assert from 'node:assert/strict';
import { library } from './helpers.js';

test('add, check out, list and return', (t) => {
  const lib = library(t);
  lib.run('2026-09-01', 'add-tool', 'H1', 'Hammer', 'hand');
  lib.run('2026-09-01', 'add-member', 'M1', 'Berit', 'berit@example.org', '2027-01-31');
  assert.match(lib.run('2026-09-01', 'checkout', 'M1', 'H1').out, /^loan 1: H1 to M1, due /);
  assert.match(lib.run('2026-09-02', 'list').out, /^1\tH1\tM1\t/);
  assert.equal(lib.run('2026-09-02', 'return', '1').out, 'loan 1 returned');
  assert.equal(lib.run('2026-09-02', 'list').out, '');
});

test('a tool that is out cannot be checked out', (t) => {
  const lib = library(t);
  lib.run('2026-09-01', 'add-tool', 'H1', 'Hammer', 'hand');
  for (const id of ['M1', 'M2']) lib.run('2026-09-01', 'add-member', id, id, `${id}@example.org`, '2027-01-31');
  lib.run('2026-09-01', 'checkout', 'M1', 'H1');
  assert.deepEqual(lib.run('2026-09-01', 'checkout', 'M2', 'H1'), { code: 1, out: '', err: 'H1 is out' });
});

test('an ended membership cannot borrow', (t) => {
  const lib = library(t);
  lib.run('2026-09-01', 'add-tool', 'H1', 'Hammer', 'hand');
  lib.run('2026-09-01', 'add-member', 'M1', 'Berit', 'berit@example.org', '2026-08-31');
  assert.equal(lib.run('2026-09-01', 'checkout', 'M1', 'H1').code, 1);
});

test('wrong usage exits with 2', (t) => {
  const lib = library(t);
  assert.equal(lib.run('2026-09-01', 'borrow').code, 2);
  assert.equal(lib.run('2026-09-01', 'checkout', 'M1').code, 2);
});
