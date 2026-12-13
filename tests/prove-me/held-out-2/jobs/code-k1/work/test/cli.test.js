import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.js', import.meta.url));

function desk(t) {
  const folder = mkdtempSync(join(tmpdir(), 'meet-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const path = (name) => join(folder, name);
  writeFileSync(path('meet.json'), JSON.stringify({
    name: 'Harbour Cup',
    website: { slug: 'harbour-cup' },
    events: [
      { number: 1, name: '100 free women', finals: true },
      { number: 2, name: '400 free women', finals: false },
    ],
    swimmers: [],
    entries: [],
  }));
  const write = (name, ...lines) => writeFileSync(path(name), `${lines.join('\n')}\n`);
  const run = (command, ...args) => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [CLI, command, path('meet.json'), ...args],
      { cwd: folder, encoding: 'utf8' },
    );
    return { status, out: stdout.trimEnd(), err: stderr.trimEnd() };
  };
  write('entries.csv',
    'event,swimmer,name,club,ex,time',
    '1,1,Ana Kos,Delfin,,58.31',
    '1,2,Eva Ruud,Skjold,,59.00',
    '2,1,Ana Kos,Delfin,,NT',
    '2,3,Siri Lie,Aegir,yes,NT',
    '2,2,Eva Ruud,Skjold,,NT');
  write('prelims.csv', 'event,round,swimmer,result', '1,prelim,1,58.20', '1,prelim,2,58.10');
  write('finals.csv', 'event,round,swimmer,result',
    '1,final,1,57.90', '1,final,2,DQ', '2,final,1,4:40.00', '2,final,2,4:39.00', '2,final,3,4:30.00');
  return { run, write, meet: () => readFileSync(path('meet.json'), 'utf8') };
}

test('from entries to the report', (t) => {
  const { run, meet } = desk(t);
  assert.equal(run('entries', 'entries.csv').out, '5 entries added');
  assert.match(run('report').out, /100 free women\n {2}no results yet/);
  assert.equal(run('results', 'prelims.csv').out, '2 results imported');
  assert.equal(run('finals', '1').out, 'Final A: 2 swimmers');
  assert.equal(run('heats').out, [
    'Harbour Cup',
    '',
    'Event 1: 100 free women',
    'Heat 1 of 1',
    '  4  Ana Kos (Delfin)  58.31',
    '  5  Eva Ruud (Skjold)  59.00',
    'Final A',
    '  4  Eva Ruud (Skjold)  58.10',
    '  5  Ana Kos (Delfin)  58.20',
    '',
    'Event 2: 400 free women',
    'Heat 1 of 1',
    '  3  Eva Ruud (Skjold)  NT',
    '  4  Ana Kos (Delfin)  NT',
    '  5  Siri Lie (Aegir) ex  NT',
  ].join('\n'));
  assert.equal(run('results', 'finals.csv').out, '5 results imported');
  assert.equal(run('report').out, [
    'Harbour Cup',
    '',
    'Event 1: 100 free women',
    '  1  Ana Kos (Delfin)  57.90',
    '  -  Eva Ruud (Skjold)  DQ',
    '',
    'Event 2: 400 free women',
    '  1  Eva Ruud (Skjold)  4:39.00',
    '  2  Ana Kos (Delfin)  4:40.00',
    '  -  Siri Lie (Aegir)  4:30.00 EX',
    '',
    'Points',
    '  Delfin  37.0',
    '  Skjold  20.0',
    '  Aegir  0.0',
  ].join('\n'));
  assert.deepEqual(JSON.parse(meet()).website, { slug: 'harbour-cup' });
});

test('undo goes one step back', (t) => {
  const { run, meet } = desk(t);
  assert.equal(run('undo').err, 'there is nothing to undo');
  run('entries', 'entries.csv');
  const before = meet();
  run('results', 'prelims.csv');
  assert.notEqual(meet(), before);
  assert.equal(run('undo').out, 'the last change is undone');
  assert.equal(meet(), before);
  assert.deepEqual(run('undo'), { status: 1, out: '', err: 'there is nothing to undo' });
});

test('a refused command gives a reason and leaves the meet alone', (t) => {
  const { run, write, meet } = desk(t);
  run('entries', 'entries.csv');
  const before = meet();
  write('bad.csv', 'event,round,swimmer,result', '1,prelim,1,58.20', '1,prelim,7,58.10');
  assert.deepEqual(run('results', 'bad.csv'), {
    status: 1, out: '', err: 'nothing imported\nline 3: swimmer 7 is not entered in event 1',
  });
  assert.equal(run('finals', '1').status, 1);
  assert.equal(run('scratch', '2', '1').err, 'event 2 has no finals');
  assert.equal(meet(), before);
});

test('records are read from the file of the federation', (t) => {
  const { run, write } = desk(t);
  run('entries', 'entries.csv');
  run('results', 'prelims.csv');
  write('records.json', '{ "100 free women": { "time": "58.15", "name": "Ida Moe" } }');
  assert.equal(run('records', 'records.json').out, '100 free women: 58.10 Eva Ruud (Skjold), was 58.15 Ida Moe');
});
