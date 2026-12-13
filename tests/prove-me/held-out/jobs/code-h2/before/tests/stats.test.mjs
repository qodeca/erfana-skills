import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run } from './helpers.mjs';

const FILM = `1
00:00:01,000 --> 00:00:03,500
Good morning.

2
00:00:05,000 --> 00:00:07,500
<i>Is anybody there?</i>
`;

test('stats counts cues and adds up their time', () => {
  const { code, out } = run('stats', FILM);
  assert.equal(code, 0);
  assert.equal(out, 'cues: 2\nends at: 00:00:07,500\nshown for: 00:00:05,000\n');
});

test('stats reads Windows line endings and a byte order mark', () => {
  const { code, out } = run('stats', `\uFEFF${FILM.replaceAll('\n', '\r\n')}`);
  assert.equal(code, 0);
  assert.match(out, /^cues: 2$/m);
});

test('stats refuses a file that is not SRT', () => {
  const { code, out, err } = run('stats', 'Good morning.\n');
  assert.equal(code, 2);
  assert.equal(out, '');
  assert.match(err, /line 1/);
});
