import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { festival, flat, judges, run, scores } from './helpers.js';

function example(t) {
  return festival(t, {
    choirs: [
      'C1,"Tom & ""Jerry"" <b>",Lydvik,adult,20',
      'C2,"Sol, sang",Haugvik,adult,12',
      'C3,Ekko,Nesodd,adult,30',
      'C4,Smaatroll,Lia,children,15',
      'C5,Vesper,Tromvik,seniors,15',
    ],
    judges: judges(6),
    conflicts: ['J2,C1'],
    scores: [
      ...scores('C1', [17, 17, 17], [1, 1, 1], [16, 17, 18], [20, 20, 20], [10, 10, 10], [17, 17, 17.5]),
      ...flat('C2', [14, 14, 14], 6),
      ...flat('C3', [14, 14, 14], 6),
      ...flat('C4', [10, 10, 10], 6),
    ],
    penalties: ['C1,"late, twice",0.5', 'C5,late,1'],
    votes: ['T1,C2', 'T2,C3', 'T3,C5'],
  });
}

const read = (folder, ...path) => readFileSync(join(folder, 'out', ...path), 'utf8');

test('results.csv', (t) => {
  const folder = example(t);
  assert.equal(run('results', folder).code, 0);
  assert.equal(read(folder, 'results.csv'), [
    'category,place,choir,name,town,score,diploma',
    'children,1,C4,Smaatroll,Lia,30.00,',
    'adult,1,C1,"Tom & ""Jerry"" <b>",Lydvik,50.67,gold',
    'adult,2,C2,"Sol, sang",Haugvik,42.00,silver',
    'adult,2,C3,Ekko,Nesodd,42.00,silver',
    'seniors,,C5,Vesper,Tromvik,,',
    '',
  ].join('\n'));
});

test('results.html has the names as text and no choirs that did not sing', (t) => {
  const folder = example(t);
  run('results', folder);
  const html = read(folder, 'results.html');
  assert.match(html, /<td>Tom &amp; &quot;Jerry&quot; &lt;b&gt;<\/td>/);
  assert.doesNotMatch(html, /<b>|Vesper|Seniors|Youth/);
  assert.match(html, /Grand Prix: Tom &amp; &quot;Jerry&quot; &lt;b&gt; \(Lydvik\)/);
  assert.match(html, /Audience prize: Sol, sang \(Haugvik\) and Ekko \(Nesodd\)/);
  assert.doesNotMatch(html, /src=|href=|@import|url\(/);
});

test('the sheet shows numbers, marks, penalties and the place', (t) => {
  const folder = example(t);
  run('results', folder);
  assert.deepEqual(readdirSync(join(folder, 'out', 'sheets')).sort(), ['C1.txt', 'C2.txt', 'C3.txt', 'C4.txt']);
  const text = read(folder, 'sheets', 'C1.txt');
  const rows = text.split('\n').filter((line) => line.startsWith('Judge')).map((line) => line.split(/ {2,}/));
  assert.deepEqual(rows, [
    ['Judge 1', '17', '17', '17', '51'],
    ['Judge 3', '16', '17', '18', '51'],
    ['Judge 4', '20', '20', '20', '60 *'],
    ['Judge 5', '10', '10', '10', '30 *'],
    ['Judge 6', '17', '17', '17.5', '51.5'],
  ]);
  assert.match(text, /Penalty: -0\.5 \(late, twice\)\nScore: 50\.67\nPlace: 1\nDiploma: gold\n$/);
});

test('no name of a judge is in any file', (t) => {
  const folder = example(t);
  run('results', folder);
  const files = readdirSync(join(folder, 'out'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile());
  assert.equal(files.length, 6);
  for (const name of ['results.csv', 'results.html', 'sheets/C1.txt', 'sheets/C2.txt', 'sheets/C3.txt', 'sheets/C4.txt']) {
    assert.doesNotMatch(read(folder, name), /Judge Name/);
  }
});

test('a new run replaces the folder', (t) => {
  const folder = example(t);
  mkdirSync(join(folder, 'out', 'sheets'), { recursive: true });
  writeFileSync(join(folder, 'out', 'sheets', 'C99.txt'), 'old');
  run('results', folder);
  const first = read(folder, 'results.csv');
  run('results', folder);
  assert.equal(readdirSync(join(folder, 'out', 'sheets')).includes('C99.txt'), false);
  assert.equal(read(folder, 'results.csv'), first);
});

test('the text for the stage', (t) => {
  const folder = example(t);
  const { code, out } = run('announce', folder);
  assert.equal(code, 0);
  assert.equal(out, [
    'Category children',
    '  Place 1: Smaatroll (Lia), 30.00 points',
    '',
    'Category adult',
    '  Place 2: Sol, sang (Haugvik), silver and Ekko (Nesodd), silver, 42.00 points',
    '  Place 1: Tom & "Jerry" <b> (Lydvik), gold, 50.67 points',
    '',
    'Audience prize: Sol, sang (Haugvik) and Ekko (Nesodd)',
    'Grand Prix: Tom & "Jerry" <b> (Lydvik)',
  ].join('\n'));
  assert.deepEqual(readdirSync(folder).includes('out'), false);
});

test('without a choir that qualifies the prizes are not awarded', (t) => {
  const folder = festival(t, { choirs: ['C1,Ekko,Nesodd,youth,20'], scores: flat('C1', [5, 5, 5]) });
  assert.match(run('announce', folder).out, /Audience prize: not awarded\nGrand Prix: not awarded$/);
});
