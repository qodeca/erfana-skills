import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './fixtures.js';
import { library } from './helpers.js';

test('a loan lasts 14 days, for a machine 7', (t) => {
  const lib = library(t, sample());
  assert.match(lib.run('2026-10-01', 'checkout', 'M1', 'H1').out, /due 2026-10-15$/);
  assert.match(lib.run('2026-10-01', 'checkout', 'M1', 'S1').out, /due 2026-10-08$/);
});

test('the due date is not after the end of the membership', (t) => {
  const data = sample();
  data.members[0].expires = '2026-10-10';
  const lib = library(t, data);
  assert.match(lib.run('2026-10-01', 'checkout', 'M1', 'H1').out, /due 2026-10-10$/);
  assert.match(lib.run('2026-10-05', 'renew', '1').err, /membership of M1 ends/);
});

test('a loan can be renewed twice, counted from the due date', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  assert.equal(lib.run('2026-10-02', 'renew', '1').out, 'loan 1: due 2026-10-29');
  assert.equal(lib.run('2026-10-29', 'renew', '1').out, 'loan 1: due 2026-11-12');
  assert.equal(lib.run('2026-11-01', 'renew', '1').code, 1);
});

test('no renewal when overdue or reserved', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  lib.run('2026-10-01', 'checkout', 'M1', 'H2');
  assert.match(lib.run('2026-10-16', 'renew', '1').err, /overdue/);
  lib.run('2026-10-02', 'reserve', 'M2', 'H2');
  assert.match(lib.run('2026-10-03', 'renew', '2').err, /reserved/);
});

test('four tools at home are the limit', (t) => {
  const lib = library(t, sample());
  for (const tool of ['H1', 'H2', 'H10', 'P1']) assert.equal(lib.run('2026-10-01', 'checkout', 'M1', tool).code, 0);
  assert.match(lib.run('2026-10-01', 'checkout', 'M1', 'G1').err, /4 tools at home/);
});

test('machines are for people of 18 and older', (t) => {
  const data = sample();
  data.members[0].born = '2008-10-02';
  delete data.members[1].born;
  const lib = library(t, data);
  assert.match(lib.run('2026-10-01', 'checkout', 'M1', 'S1').err, /under 18/);
  assert.match(lib.run('2026-10-01', 'checkout', 'M2', 'S1').err, /not known/);
  assert.equal(lib.run('2026-10-02', 'checkout', 'M1', 'S1').code, 0);
});

test('a damaged tool is neither lent nor held until it is repaired', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  lib.run('2026-10-02', 'reserve', 'M2', 'H1');
  lib.run('2026-10-05', 'return', '1', '--damaged');
  assert.equal(lib.data().reservations[0].until, undefined);
  assert.match(lib.run('2026-10-05', 'checkout', 'M2', 'H1').err, /in repair/);
  lib.run('2026-10-12', 'repaired', 'H1');
  assert.equal(lib.data().reservations[0].until, '2026-10-15');
  assert.equal(lib.run('2026-10-13', 'checkout', 'M2', 'H1').code, 0);
});
