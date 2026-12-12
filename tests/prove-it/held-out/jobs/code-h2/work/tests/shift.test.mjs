import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run } from './helpers.mjs';

// Builds SRT from [number, start, end, ...text] with "\n" line endings.
const srt = (...cues) =>
  cues
    .map(([number, start, end, ...text]) => [number, `${start} --> ${end}`, ...text, ''].join('\n'))
    .join('\n');

const FILM = srt(
  [1, '00:00:01,000', '00:00:03,500', 'Good morning.'],
  [2, '00:00:05,000', '00:00:07,500', '<i>Is anybody there?</i>', 'Hello?  '],
  [3, '00:00:09,000', '00:00:11,000', 'No.'],
);

function writes(content, options, expected) {
  const { code, out, err, fileAfter } = run('shift', content, ...options);
  assert.equal(err, '');
  assert.equal(out, expected);
  assert.equal(code, 0);
  assert.equal(fileAfter, content);
}

function refuses(content, options, code, message) {
  const result = run('shift', content, ...options);
  assert.equal(result.code, code);
  assert.equal(result.out, '');
  assert.match(result.err, message);
}

test('rule 1: moves every cue later or earlier', () => {
  writes(
    FILM,
    ['--by', '1500'],
    srt(
      [1, '00:00:02,500', '00:00:05,000', 'Good morning.'],
      [2, '00:00:06,500', '00:00:09,000', '<i>Is anybody there?</i>', 'Hello?  '],
      [3, '00:00:10,500', '00:00:12,500', 'No.'],
    ),
  );
  writes(
    FILM,
    ['--by', '-1000'],
    srt(
      [1, '00:00:00,000', '00:00:02,500', 'Good morning.'],
      [2, '00:00:04,000', '00:00:06,500', '<i>Is anybody there?</i>', 'Hello?  '],
      [3, '00:00:08,000', '00:00:10,000', 'No.'],
    ),
  );
});

test('rule 1: --after moves only cues that start at or after the time', () => {
  const expected = srt(
    [1, '00:00:01,000', '00:00:03,500', 'Good morning.'],
    [2, '00:00:04,000', '00:00:06,500', '<i>Is anybody there?</i>', 'Hello?  '],
    [3, '00:00:08,000', '00:00:10,000', 'No.'],
  );
  writes(FILM, ['--by', '-1000', '--after', '00:00:05,000'], expected);
  writes(FILM, ['--after', '00:00:03,500', '--by', '-1000'], expected);
});

test('rule 2: a moved cue may touch a cue that stays but not start before its end', () => {
  const { code, out } = run('shift', FILM, '--by', '-1500', '--after', '00:00:05,000');
  assert.equal(code, 0);
  assert.match(out, /^00:00:03,500 --> 00:00:06,000$/m);
  refuses(FILM, ['--by', '-1501', '--after', '00:00:05,000'], 1, /: 2\n$/);
});

test('rule 2: lists every such cue with its number in the input file', () => {
  const content = srt(
    [10, '00:00:01,000', '00:00:20,000', 'A long one.'],
    [20, '00:00:05,000', '00:00:06,000', 'Over it.'],
    [30, '00:00:12,000', '00:00:13,000', 'Over it too.'],
    [40, '00:00:30,000', '00:00:31,000', 'Clear.'],
  );
  refuses(content, ['--by', '2000', '--after', '00:00:05,000'], 1, /: 20, 30\n$/);
});

test('rule 2: the check comes before cues are left out', () => {
  refuses(FILM, ['--by', '-60000', '--after', '00:00:09,000'], 1, /: 3\n$/);
});

test('rule 3: moved cues may overlap each other', () => {
  writes(
    srt([1, '00:00:05,000', '00:00:08,000', 'You...'], [2, '00:00:06,000', '00:00:07,000', 'Me?']),
    ['--by', '1000', '--after', '00:00:01,000'],
    srt([1, '00:00:06,000', '00:00:09,000', 'You...'], [2, '00:00:07,000', '00:00:08,000', 'Me?']),
  );
});

test('rules 4 and 5: cues before zero are left out or cut, and the rest renumbered', () => {
  writes(
    FILM,
    ['--by', '-3500'],
    srt(
      [1, '00:00:01,500', '00:00:04,000', '<i>Is anybody there?</i>', 'Hello?  '],
      [2, '00:00:05,500', '00:00:07,500', 'No.'],
    ),
  );
  writes(
    srt([7, '00:00:01,000', '00:00:03,500', 'Good morning.']),
    ['--by', '-3499'],
    srt([1, '00:00:00,000', '00:00:00,001', 'Good morning.']),
  );
});

test('rule 6: whatever follows the end time stays', () => {
  writes(
    srt([1, '99:59:59,000', '99:59:59,500 X1:100 X2:200', 'Up here']),
    ['--by', '1000'],
    srt([1, '100:00:00,000', '100:00:00,500 X1:100 X2:200', 'Up here']),
  );
});

test('rule 7: writes nothing when no cue is left', () => {
  writes(`\uFEFF${FILM}`, ['--by', '-11000'], '');
  writes('', ['--by', '10'], '');
});

test('rule 7: extra blank lines in the input become one', () => {
  writes(`\n${FILM.replaceAll('\n\n', '\n\n\n')}\n\n`, ['--by', '0'], FILM);
});

test('rule 8: keeps Windows line endings and the byte order mark', () => {
  const content = `\uFEFF${FILM.replaceAll('\n', '\r\n')}`;
  writes(content, ['--by', '0'], content);
});

test('rule 9: wrong options, missing file, not SRT', () => {
  for (const options of [
    [],
    ['--by'],
    ['--by', '1.5'],
    ['--by', 'soon'],
    ['--by', ''],
    ['--by', '1', '--by', '2'],
    ['--by', '1', '--after', '10:00'],
    ['--by', '1', '--until', '00:10:00,000'],
  ]) {
    refuses(FILM, options, 2, /./);
  }
  refuses(null, ['--by', '1'], 2, /film\.srt/);
  refuses('Good morning.\n', ['--by', '1'], 2, /line 1/);
  assert.equal(run('shift', FILM.replace('2\n', 'two\n'), '--by', '1').code, 2);
});
