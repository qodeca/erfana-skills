import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './fixtures.js';
import { library } from './helpers.js';

const owed = (lib, id) => lib.data().members.find((m) => m.id === id).owed ?? 0;

test('late days cost 0.50 and for machines 2.00, without Sundays', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1'); // due on Thursday 15 October
  lib.run('2026-10-08', 'checkout', 'M2', 'S1'); // due on Thursday 15 October
  assert.match(lib.run('2026-10-19', 'return', '1').out, /late fee 1\.50$/);
  assert.match(lib.run('2026-10-19', 'return', '2').out, /late fee 6\.00$/);
  assert.equal(owed(lib, 'M1'), 150);
});

test('entered closures cost nothing, and entering one twice is fine', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  assert.equal(lib.run('2026-10-01', 'close-day', '2026-10-16').code, 0);
  assert.equal(lib.run('2026-10-01', 'close-day', '2026-10-16').code, 0);
  assert.match(lib.run('2026-10-19', 'return', '1').out, /late fee 1\.00$/);
});

test('on time costs nothing and a loan never more than 20.00', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  assert.equal(lib.run('2026-10-15', 'return', '1').out, 'loan 1 returned');
  lib.run('2026-10-15', 'checkout', 'M1', 'S1');
  assert.match(lib.run('2027-01-15', 'return', '2').out, /late fee 20\.00$/);
});

test('from 15.00 on nothing can be checked out, renewed or reserved', (t) => {
  const data = sample();
  data.members[0].owed = 1500;
  data.members[1].owed = 1499;
  data.loans.push({ id: 1, memberId: 'M1', toolId: 'H1', out: '2026-10-01', due: '2026-10-15', returned: null, renewals: 0 });
  data.loans.push({ id: 2, memberId: 'M3', toolId: 'H2', out: '2026-10-01', due: '2026-10-15', returned: null, renewals: 0 });
  data.nextLoan = 3;
  const lib = library(t, data);
  for (const command of [['checkout', 'M1', 'P1'], ['renew', '1'], ['reserve', 'M1', 'H2']]) {
    assert.match(lib.run('2026-10-02', ...command).err, /owes 15\.00/);
  }
  assert.equal(lib.run('2026-10-02', 'reserve', 'M2', 'H2').code, 0);
});

test('payments', (t) => {
  const data = sample();
  data.members[0].owed = 450;
  const lib = library(t, data);
  assert.equal(lib.run('2026-10-02', 'pay', 'M1', '4.00').out, 'M1 owes 0.50');
  for (const amount of ['0.51', '0', '-1', '0.505', 'x']) {
    assert.equal(lib.run('2026-10-02', 'pay', 'M1', amount).code, 1);
  }
  assert.equal(owed(lib, 'M1'), 50);
});
