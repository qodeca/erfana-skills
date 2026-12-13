import test from 'node:test';
import assert from 'node:assert/strict';
import { sample } from './fixtures.js';
import { library } from './helpers.js';

// H1 is out to M1 and due on 15 October.
function lent(t, member = 'M1') {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', member, 'H1');
  return lib;
}

test('reminders on the day before and 1, 7 and 14 days after the due date', (t) => {
  const lib = lent(t);
  for (let day = 10; day <= 31; day += 1) lib.run(`2026-10-${day}`, 'daily');
  assert.deepEqual(lib.data().messages.map((m) => [m.date, m.kind]), [
    ['2026-10-14', 'due-tomorrow'],
    ['2026-10-16', 'overdue'],
    ['2026-10-22', 'overdue'],
    ['2026-10-29', 'overdue'],
  ]);
});

test('a message has date, member, tool and kind', (t) => {
  const lib = lent(t);
  lib.run('2026-10-14', 'daily');
  assert.deepEqual(lib.data().messages, [
    { date: '2026-10-14', memberId: 'M1', toolId: 'H1', kind: 'due-tomorrow' },
  ]);
});

test('running daily twice on one day sends nothing twice', (t) => {
  const lib = lent(t);
  lib.run('2026-10-21', 'daily');
  const once = lib.data().messages;
  lib.run('2026-10-21', 'daily');
  assert.deepEqual(lib.data().messages, once);
});

test('nobody without e-mail gets a message', (t) => {
  const lib = lent(t, 'M4');
  assert.equal(lib.run('2026-10-14', 'daily').out, '0 messages');
});
