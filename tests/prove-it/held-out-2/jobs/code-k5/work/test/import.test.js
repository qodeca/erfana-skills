import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { importReads } from '../src/import-reads.js';
import { makeFolder } from './helpers.js';

const HEADER = 'box;seq;bib;point;time';

function setup(t, reads) {
  const folder = makeFolder(t, { reads });
  return {
    add(...lines) {
      const file = join(folder, 'box.txt');
      writeFileSync(file, `${lines.join('\r\n')}\r\n`);
      return importReads(folder, file);
    },
    lines: (name) => readFileSync(join(folder, name), 'utf8').trimEnd().split('\n'),
    has: (name) => existsSync(join(folder, name)),
  };
}

test('a box that is read out again only adds what is new', (t) => {
  const race = setup(t, ['1;1;14;start;09:00:03']);
  const box = [HEADER, '2;1;14;top;09:31:00.4', '2;2;9;top;09:33:10'];
  assert.deepEqual(race.add(...box), { added: 2, known: 0, rejected: 0 });
  assert.deepEqual(race.add(...box, '2;3;20;top;09:40:00'), { added: 1, known: 2, rejected: 0 });
  assert.deepEqual(race.lines('reads.csv'), [
    HEADER, '1;1;14;start;09:00:03', '2;1;14;top;09:31:00.4', '2;2;9;top;09:33:10', '2;3;20;top;09:40:00',
  ]);
  assert.equal(race.has('rejected.csv'), false);
});

test('reads.csv is made when it is not there', (t) => {
  const race = setup(t);
  race.add(HEADER, '3;1;14;finish;10:31:00');
  assert.deepEqual(race.lines('reads.csv'), [HEADER, '3;1;14;finish;10:31:00']);
});

test('bad lines of all boxes are kept once, with the reason', (t) => {
  const race = setup(t, []);
  const first = [HEADER, '2;1;14;top', '2;2;x4;top;09:30:00', '', '2;3;14;topp;09:30:00', '2;4;14;top;9h30'];
  assert.deepEqual(race.add(...first), { added: 0, known: 0, rejected: 4 });
  assert.deepEqual(race.add(...first), { added: 0, known: 0, rejected: 4 });
  race.add(HEADER, '3;1;14;finish;1');
  assert.deepEqual(race.lines('rejected.csv'), [
    'not five fields;2;1;14;top',
    'bib is not a number;2;2;x4;top;09:30:00',
    'unknown point;2;3;14;topp;09:30:00',
    'time cannot be read;2;4;14;top;9h30',
    'time cannot be read;3;1;14;finish;1',
  ]);
});

test('a file without the header changes nothing', (t) => {
  const race = setup(t, ['1;1;14;start;09:00:03']);
  assert.throws(() => race.add('2;1;14;top;09:31:00'), /does not begin with box;seq/);
  assert.deepEqual(race.lines('reads.csv'), [HEADER, '1;1;14;start;09:00:03']);
});
