import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './fixtures.js';
import { library } from './helpers.js';

// H1 is out to M1; M2 and M3 wait for it.
function queued(t) {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  lib.run('2026-10-02', 'reserve', 'M2', 'H1');
  lib.run('2026-10-02', 'reserve', 'M3', 'H1');
  return lib;
}

const holds = (lib) => lib.data().reservations.map((r) => [r.memberId, r.until ?? null]);
const ready = (lib) => lib.data().messages.filter((m) => m.kind === 'ready').map((m) => [m.date, m.memberId]);

test('only tools that cannot be checked out can be reserved', (t) => {
  const lib = library(t, sample());
  assert.match(lib.run('2026-10-01', 'reserve', 'M2', 'H1').err, /free/);
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  assert.match(lib.run('2026-10-01', 'reserve', 'M1', 'H1').err, /at home/);
  assert.equal(lib.run('2026-10-01', 'reserve', 'M2', 'H1').out, 'reserved, place 1');
  assert.match(lib.run('2026-10-01', 'reserve', 'M2', 'H1').err, /already/);
});

test('three reservations are the limit', (t) => {
  const lib = library(t, sample());
  for (const tool of ['H1', 'H2', 'H10', 'P1']) lib.run('2026-10-01', 'checkout', 'M1', tool);
  for (const tool of ['H1', 'H2', 'H10']) assert.equal(lib.run('2026-10-01', 'reserve', 'M2', tool).code, 0);
  assert.match(lib.run('2026-10-01', 'reserve', 'M2', 'P1').err, /3 reservations/);
});

test('a returned tool is held for the first person in the queue', (t) => {
  const lib = queued(t);
  lib.run('2026-10-05', 'return', '1');
  assert.deepEqual(holds(lib), [['M2', '2026-10-08'], ['M3', null]]);
  assert.deepEqual(ready(lib), [['2026-10-05', 'M2']]);
  assert.match(lib.run('2026-10-06', 'checkout', 'M3', 'H1').err, /held for M2/);
  assert.equal(lib.run('2026-10-06', 'checkout', 'M2', 'H1').code, 0);
  assert.deepEqual(holds(lib), [['M3', null]]);
});

test('cancelling passes the hold on', (t) => {
  const lib = queued(t);
  lib.run('2026-10-05', 'return', '1');
  lib.run('2026-10-07', 'cancel-reservation', 'M2', 'H1');
  assert.deepEqual(holds(lib), [['M3', '2026-10-10']]);
  assert.deepEqual(ready(lib), [['2026-10-05', 'M2'], ['2026-10-07', 'M3']]);
});

test('daily passes the hold on after the last day', (t) => {
  const lib = queued(t);
  lib.run('2026-10-05', 'return', '1');
  lib.run('2026-10-08', 'daily');
  assert.equal(holds(lib)[0][0], 'M2');
  lib.run('2026-10-09', 'daily');
  assert.deepEqual(holds(lib).map(([id]) => id), ['M3']);
  lib.run('2026-10-20', 'daily');
  assert.deepEqual(holds(lib), []);
  assert.equal(lib.run('2026-10-20', 'checkout', 'M1', 'H1').code, 0);
});
