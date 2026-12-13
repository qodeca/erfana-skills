import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './fixtures.js';
import { library } from './helpers.js';

test('the report counts loans, days out and fees of the month', (t) => {
  const lib = library(t, sample());
  lib.run('2026-09-28', 'checkout', 'M1', 'H1'); // due 12 October
  lib.run('2026-10-14', 'return', '1'); // two days late
  lib.run('2026-10-20', 'checkout', 'M2', 'H1'); // still out
  lib.run('2026-10-20', 'checkout', 'M2', 'G1');
  lib.run('2026-10-20', 'return', '3');
  assert.equal(lib.run('2026-10-25', 'report', '2026-10').out, [
    'tool,name,loans,days_out,fees',
    'G1,"Hedge trimmer, long reach",1,0,0.00',
    'H1,Socket set,1,19,1.00',
    'H2,"Pipe wrench 24""",0,0,0.00',
    'H10,Tile cutter,0,0,0.00',
    'S1,Floor sander,0,0,0.00',
    'P1,Cordless drill,0,0,0.00',
    'total,,2,19,1.00',
  ].join('\n'));
  assert.match(lib.run('2026-11-02', 'report', '2026-09').out, /^H1,Socket set,1,3,0\.00$/m);
});

test('a wrong month is refused', (t) => {
  const lib = library(t, sample());
  assert.equal(lib.run('2026-10-25', 'report', '2026-13').code, 1);
});
