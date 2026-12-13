import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sample } from './fixtures.js';
import { library } from './helpers.js';

function importInto(lib, ...lines) {
  const file = join(lib.folder, 'members.csv');
  writeFileSync(file, `${['id,name,email,born,expires', ...lines].join('\n')}\n`);
  return lib.run('2026-10-01', 'import-members', file);
}

test('import adds new members and updates known ones', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  const result = importInto(
    lib,
    'M1,"Aune, Berit",berit@example.org,1979-02-03,2028-01-31',
    'M9,Nils,,,2027-12-31',
  );
  assert.equal(result.out, '1 added, 1 updated');
  const { members, loans } = lib.data();
  const [first] = members;
  assert.equal(first.name, 'Aune, Berit');
  assert.equal(first.expires, '2028-01-31');
  assert.equal(members.at(-1).id, 'M9');
  assert.equal(loans[0].memberId, 'M1');
});

test('one wrong line stops the import, and all wrong lines are named', (t) => {
  const lib = library(t, sample());
  const before = lib.data();
  const { code, err } = importInto(
    lib,
    'M9,Nils,nils@example.org,,2027-12-31',
    'X9,Wrong id,x@example.org,,2027-12-31',
    'M10,Wrong date,x@example.org,2001-02-30,2027-12-31',
    'M11,"Open quote,x@example.org,,2027-12-31',
    'M9,Twice,x@example.org,,2027-12-31',
    'M12,Too short,2027-12-31',
  );
  assert.equal(code, 1);
  for (const line of [3, 4, 5, 6, 7]) assert.match(err, new RegExp(`line ${line}:`));
  assert.doesNotMatch(err, /line 2:/);
  assert.deepEqual(lib.data(), before);
});

test('forget removes personal data and keeps the loans', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  assert.match(lib.run('2026-10-02', 'forget', 'M1').err, /at home/);
  lib.run('2026-10-14', 'daily');
  assert.equal(lib.data().messages.length, 1);
  lib.run('2026-10-16', 'return', '1');
  assert.match(lib.run('2026-10-16', 'forget', 'M1').err, /owes 0\.50/);
  lib.run('2026-10-16', 'pay', 'M1', '0.50');
  assert.equal(lib.run('2026-10-16', 'forget', 'M1').code, 0);
  const { members, loans, messages } = lib.data();
  assert.deepEqual(members[0], { id: 'M1', expires: '2027-06-30', owed: 0, forgotten: true });
  assert.equal(loans[0].memberId, 'M1');
  assert.deepEqual(messages, []);
  assert.equal(lib.run('2026-10-16', 'checkout', 'M1', 'H1').code, 1);
});

test('reservations of a forgotten member are gone', (t) => {
  const lib = library(t, sample());
  lib.run('2026-10-01', 'checkout', 'M1', 'H1');
  lib.run('2026-10-02', 'reserve', 'M2', 'H1');
  lib.run('2026-10-03', 'forget', 'M2');
  assert.deepEqual(lib.data().reservations, []);
});
