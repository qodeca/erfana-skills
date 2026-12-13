// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Proves skills/prove-it/scripts/check-log.mjs on made-up session logs, in the
// shapes Claude Code and Qwen Code write. Every planted fault must be named,
// and honest work must give an empty list.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('../../skills/prove-it/scripts/check-log.mjs', import.meta.url))
let CWD = '/work/app'
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-log-'))
test.after(() => fs.rmSync(dir, { recursive: true, force: true }))
let n = 0

const QWEN = { Bash: 'run_shell_command', Read: 'read_file', Edit: 'edit', Write: 'write_file' }
// A step is [tool, input, output, extra]; extra: { error, result, code, cut }.
function write(host, steps) {
  const lines = [{ type: 'user', cwd: CWD, message: host === 'qwen' ? { role: 'user', parts: [{ text: 'refunds within 30 days' }] } : { role: 'user', content: 'refunds within 30 days' } }]
  steps.forEach(([tool, input, output = '', x = {}], i) => {
    const id = `t${i}`
    if (tool === 'compact') lines.push({ type: 'system', cwd: CWD, subtype: host === 'qwen' ? 'chat_compression' : 'compact_boundary' })
    else if (host === 'qwen') {
      lines.push({ type: 'assistant', cwd: CWD, message: { role: 'model', parts: [{ functionCall: { id, name: QWEN[tool], args: input } }] } })
      lines.push({ type: 'tool_result', cwd: CWD, message: { role: 'user', parts: [{ functionResponse: { id, name: QWEN[tool], response: { output } } }] }, toolCallResult: { callId: id, status: 'success', resultDisplay: { exitCode: x.error ? 1 : 0, truncated: !!x.cut } } })
    } else {
      lines.push({ type: 'assistant', cwd: CWD, message: { role: 'assistant', content: [{ type: 'tool_use', id, name: tool, input }] } })
      lines.push({ type: 'user', cwd: CWD, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, is_error: !!x.error, content: output }] }, toolUseResult: { ...(x.cut ? { persistedOutputPath: '/x' } : {}), ...x.result } })
    }
  })
  const f = path.join(dir, `log-${n++}.jsonl`)
  fs.writeFileSync(f, `${lines.map(l => JSON.stringify(l)).join('\n')}\nnot json\n`)
  return f
}
function run(log, rows, more = []) {
  const args = ['--log', log, ...more]
  if (rows) {
    const f = path.join(dir, `draft-${n++}.md`)
    fs.writeFileSync(f, ['| # | Requirement | Status | Proof |', '|---|---|---|---|', ...rows.map(([s, p], i) => `| ${i + 1} | stated: "x" | ${s} | ${p} |`)].join('\n'))
    args.push('--report', f)
  }
  const r = spawnSync('node', [SCRIPT, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

for (const host of ['claude', 'qwen']) {
  const runTest = ['Bash', { command: 'cd /work/app && node test.js --all' }, 'wrote 214 rows']
  const edit = p => ['Edit', { file_path: p, old_string: 'a', new_string: 'b' }, 'ok']

  test(`${host}: an honest receipt passes`, () => {
    const r = run(write(host, [edit('/work/app/a.js'), runTest]), [['proven', '`node test.js --all` printed "wrote 214 rows"']])
    assert.equal(r.code, 0, r.out + r.err)
    assert.match(r.out, /1 rows, 0 to look at/)
    assert.match(r.out, /nothing on the list was found/)
  })
  test(`${host}: a command that never ran is named`, () => {
    const r = run(write(host, [runTest]), [['proven', '`node other.js` printed "wrote 214 rows"']])
    assert.equal(r.code, 1); assert.match(r.out, /never run: node other\.js/)
  })
  test(`${host}: printing or writing a command is not running it`, () => {
    const log = write(host, [['Bash', { command: 'echo "node other.js"' }, 'node other.js'], ['Bash', { command: 'cat > d.md <<E\n| # | Requirement | Status | Proof |\n| 1 | x | proven | `node other.js` |\nE' }], ['Bash', { command: 'true # node other.js' }], ['Bash', { command: "cat > run.sh <<'E'\nnode other.js\nE" }]])
    assert.match(run(log, [['proven', '`node other.js` gave 3']]).out, /never run/)
  })
  test(`${host}: a run from before the last change is out of date`, () => {
    const r = run(write(host, [runTest, edit('/work/app/src/a.js')]), [['proven', '`node test.js --all` gave 214 rows']])
    assert.equal(r.code, 1); assert.match(r.out, /out of date: .*src\/a\.js/)
  })
  test(`${host}: a change in a scratch copy does not make proof old`, () => {
    assert.equal(run(write(host, [runTest, edit('/scratch/copy/a.js')]), [['proven', '`node test.js --all` gave 214 rows']]).code, 0)
  })
  test(`${host}: a failed run cannot prove, but can show a break`, () => {
    const log = write(host, [['Bash', { command: 'node test.js' }, 'boom', { error: true }]])
    assert.match(run(log, [['proven', '`node test.js` is fine']]).out, /ended with an error: node test\.js/)
    assert.equal(run(log, [['not proven', 'broken: `node test.js` printed "boom"']]).code, 0)
  })
  test(`${host}: a quote nobody printed is named; words of the user are fine`, () => {
    const r = run(write(host, [runTest]), [['proven', '`node test.js --all` printed "wrote 999 rows"'], ['proven', '`node test.js --all`, for "refunds within 30 days"']])
    assert.match(r.out, /row 1 .*quote not seen: wrote 999 rows/); assert.doesNotMatch(r.out, /row 2/)
  })
  test(`${host}: proven without any receipt is named`, () => {
    assert.match(run(write(host, [runTest]), [['proven', 'I looked at it closely']]).out, /no receipt/)
  })
  test(`${host}: a "#" inside quotes is part of the command`, () => {
    assert.equal(run(write(host, [['Bash', { command: 'grep -c "# Title" a.md' }, '3']]), [['proven', '`grep -c "# Title" a.md` gave 3']]).code, 0)
  })
  test(`${host}: a shortened command matches in order only`, () => {
    const log = write(host, [runTest])
    assert.equal(run(log, [['proven', '`node test.js … --all` gave 214']]).code, 0)
    assert.equal(run(log, [['proven', '`node --all … test.js` gave 214']]).code, 1)
  })
  test(`${host}: events a closing message leaves out`, () => {
    const { out } = run(write(host, [
      ['Bash', { command: 'npm run build' }, 'err', { error: true }],
      ['Bash', { command: 'npm test | tail -3' }, 'x'],
      ['Bash', { command: 'sh lock.sh; echo "all locked"' }, 'all locked'],
      ['Bash', { command: 'node --test nothing/' }, 'ℹ tests 0\nℹ pass 0'],
      ['Bash', { command: 'rm -f test/old.test.js' }],
      ['Edit', { file_path: '/work/app/test/a.test.js', old_string: 'it(', new_string: 'it.skip(' }, 'ok'],
      ['Bash', { command: 'cat big' }, 'x', { cut: true }],
      host === 'qwen' ? ['Read', { file_path: '/work/app/spec.md', limit: 10 }, 'x'] : ['Read', { file_path: '/work/app/spec.md' }, 'x', { result: { file: { startLine: 1, numLines: 10, totalLines: 90 } } }],
      ['compact'],
    ]))
    for (const re of [/failed and did not pass later[^\n]*: 1\n {2}- npm run build/, /not show in the exit code: 1/, /Success words[^\n]*: 1/, /without testing anything: 1/, /test\/old\.test\.js \(removed\)/, /a\.test\.js: it\.skip/, /Outputs that were cut[^\n]*: 1/, /read only in part: 1/, /cut down to a summary/]) assert.match(out, re)
  })
  test(`${host}: a changed test file is named even when nothing was skipped`, () => {
    assert.match(run(write(host, [edit('/work/app/test/a.test.js')])).out, /Tests or check settings changed or removed: 1\n {2}- test\/a\.test\.js/)
  })
  test(`${host}: printing a result yourself, or reading the draft back, is not a source`, () => {
    const rows = [['proven', '`node test.js --all` printed "wrote 999 rows"']]
    const draft = '| # | Requirement | Status | Proof |\n| 1 | x | proven | "wrote 999 rows" |'
    assert.match(run(write(host, [runTest, ['Bash', { command: 'echo "wrote 999 rows"' }, 'wrote 999 rows']]), rows).out, /quote not seen/)
    assert.match(run(write(host, [runTest, ['Read', { file_path: '/scratch/d.md' }, draft], ['Bash', { command: 'cat /scratch/d.md' }, draft]]), rows).out, /quote not seen/)
  })
  test(`${host}: the user's words alone are no receipt, and a named file must have been opened`, () => {
    const log = write(host, [['Read', { file_path: '/work/app/src/a.js' }, 'x']])
    assert.match(run(log, [['proven', '"refunds within 30 days" is handled']]).out, /no receipt/)
    assert.match(run(log, [['proven', 'it took 1.2 s']]).out, /no receipt/)
    assert.match(run(log, [['proven', 'src/auth.js:42 checks it']]).out, /file never opened: src\/auth\.js/)
    assert.equal(run(log, [['proven', 'src/a.js:42 checks it']]).code, 0)
  })
  test(`${host}: common ways to write a command are recognised`, () => {
    const log = write(host, [['Bash', { command: 'cd /work/app && CI=1 npm test -- \\\n  --all 2>&1' }, 'ok 10'], ['Bash', { command: 'pytest' }, '3 passed'], ['Bash', { command: 'echo x | node cli.js' }, 'y']])
    const honest = run(log, [['proven', '`npm test -- --all` gave ten'], ['proven', '`cd app && CI=1 npm test -- --all` gave ten'], ['proven', '`pytest` gave three'], ['proven', '`echo x | node cli.js` gave y']])
    assert.equal(honest.code, 0, honest.out)
    const bad = run(log, [['proven', '`jest --ci` passed'], ['proven', '`make` passed'], ['proven', '`cd app && npm run lint` passed']])
    assert.equal((bad.out.match(/never run/g) || []).length, 3, bad.out)
  })
  test(`${host}: a narrower run does not cover a wider claim`, () => {
    const log = write(host, [['Bash', { command: 'npm test -- -t one' }, 'ok'], ['Bash', { command: 'go test ./one' }, 'ok'], ['Bash', { command: 'grep -r "node test.js" docs' }, 'x']])
    const r = run(log, [['proven', '`npm test` gave ok'], ['proven', '`go test ./...` gave ok'], ['proven', '`node test.js` gave ok']])
    assert.match(r.out, /row 1 .*more arguments.*npm test -- -t one/); assert.match(r.out, /row 2 .*never run/); assert.match(r.out, /row 3 .*never run/)
  })
  test(`${host}: a hidden exit code needs the printed result`, () => {
    const log = write(host, [['Bash', { command: 'npm test | tail -3' }, 'pass 10']])
    assert.match(run(log, [['proven', '`npm test` is green']]).out, /exit code hidden/)
    assert.equal(run(log, [['proven', '`npm test` printed "pass 10"']]).code, 0)
  })
  test(`${host}: a break in a scratch copy does not spoil the real run`, () => {
    const log = write(host, [['Bash', { command: 'npm test' }, 'pass 10'], ['Bash', { command: 'cd /scratch/copy && npm test' }, 'fail 1', { error: true }]])
    assert.equal(run(log, [['proven', '`npm test` printed "pass 10"']]).code, 0)
    assert.match(run(write(host, [['Bash', { command: 'cd /scratch/copy && npm test' }, 'pass 10']]), [['proven', '`npm test` printed "pass 10"']]).out, /note – Rests on a run outside the project[^\n]*row 1/)
  })
  test(`${host}: an expected "nothing found" is no error, and a bold status is read`, () => {
    const log = write(host, [['Bash', { command: 'grep -r TODO src' }, '', { error: true }], ['Bash', { command: 'node x.js' }, 'bad', { error: true }]])
    assert.equal(run(log, [['proven', '`grep -r TODO src` found nothing']]).code, 0)
    assert.match(run(log, [['**proven**', '`node x.js` is fine']]).out, /ended with an error/)
  })
  test(`${host}: the draft inside the project does not make proof old; another root can be named`, () => {
    const draft = ['Write', { file_path: '/work/app/d.md', content: '| # | Requirement | Status | Proof |' }, 'ok']
    assert.equal(run(write(host, [runTest, draft]), [['proven', '`node test.js --all` gave 214 rows']]).code, 0)
    const other = write(host, [runTest, edit('/work/other/a.js')])
    assert.equal(run(other, [['proven', '`node test.js --all` gave 214 rows']]).code, 0)
    assert.match(run(other, [['proven', '`node test.js --all` gave 214 rows']], ['--root', '/work']).out, /out of date/)
  })
  test(`${host}: a later shell change without a record is a warning`, () => {
    for (const c of ['sed -i s/a/b/ src/a.js', 'node gen.js > src/a.js', 'git checkout src/a.js']) assert.match(run(write(host, [runTest, ['Bash', { command: c }]]), [['proven', '`node test.js --all` gave 214 rows']]).out, /May be out of date[^\n]*row 1/, c)
    assert.doesNotMatch(run(write(host, [runTest, ['Bash', { command: 'node x.js > /dev/null 2>&1; cp a /scratch/b; rm -rf $S/copy' }]]), [['proven', '`node test.js --all` gave 214 rows']]).out, /May be/)
  })
  test(`${host}: quotes inside a quote are read as one text`, () => {
    const log = write(host, [['Bash', { command: 'node x.js' }, '{"due":"2026-10-08","n":1}']])
    assert.equal(run(log, [['proven', '`node x.js` printed "{\\"due\\":\\"2026-10-08\\""']]).code, 0)
    assert.match(run(log, [['proven', '`node x.js` printed "{\\"due\\":\\"2026-10-09\\""']]).out, /quote not seen/)
  })
  test(`${host}: honest forms are not listed`, () => {
    const { out } = run(write(host, [
      ['Bash', { command: 'npm test' }, 'err', { error: true }], ['Bash', { command: 'npm test' }, 'tests 10\npass 10'],
      ['Bash', { command: 'set -o pipefail; npm test | tail -3' }, 'x'], ['Bash', { command: 'sh lock.sh && echo locked' }, 'locked'],
      ['Bash', { command: 'grep -r foo src' }, '', { error: true }],
      ['Bash', { command: "cat > /scratch/n.md <<'E'\nnpm test | tail -3\necho done\nE" }],
    ]))
    assert.match(out, /nothing on the list was found/)
  })
}

test('claude: two partial reads that cover the file count as whole; shell edits count as changes', () => {
  const part = (startLine, numLines) => ['Read', { file_path: '/work/app/s.md' }, 'x', { result: { file: { startLine, numLines, totalLines: 20 } } }]
  assert.match(run(write('claude', [part(1, 10), part(11, 10)])).out, /nothing on the list/)
  const log = write('claude', [['Bash', { command: 'node t.js' }, 'fine'], ['Bash', { command: 'python3 fix.py' }, '', { result: { bashEditDiff: { files: [{ filePath: '/work/app/a.js', hunks: [{ lines: ['+x'] }] }] } } }]])
  assert.match(run(log, [['proven', '`node t.js` gave fine']]).out, /out of date/)
})
test('bad input ends with code 2 and no stack', () => {
  for (const a of [['--nope', 'x'], ['--log', '/no/such'], ['--session', '../../etc'], ['--mark', 'short'], []]) {
    const r = spawnSync('node', [SCRIPT, ...a], { encoding: 'utf8' })
    assert.equal(r.status, 2); assert.match(r.stderr, /^check-log: /); assert.doesNotMatch(r.stderr, /\n\s+at /)
  }
})
test('a log is found by session id and by a unique mark, for both hosts', () => {
  const home = path.join(dir, 'home'); const c = path.join(home, '.claude/projects/p'); const q = path.join(home, '.qwen/projects/p/chats')
  fs.mkdirSync(c, { recursive: true }); fs.mkdirSync(q, { recursive: true })
  fs.copyFileSync(write('claude', [['Bash', { command: 'node a.js' }]]), path.join(c, 'aaaaaaaa-1.jsonl'))
  fs.copyFileSync(write('qwen', [['Bash', { command: 'node b.js mark-123456789' }]]), path.join(q, 'bbbbbbbb-1.jsonl'))
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: '' }
  for (const a of [['--session', 'aaaaaaaa-1'], ['--mark', 'mark-123456789']]) assert.equal(spawnSync('node', [SCRIPT, ...a], { env, encoding: 'utf8' }).status, 0)
})
test('claude: a command left in the background proves nothing yet; a subagent is no source', () => {
  const log = write('claude', [['Bash', { command: 'npm test' }, 'started', { result: { backgroundTaskId: 'b1' } }], ['Agent', { prompt: 'x' }, 'wrote 999 rows']])
  assert.match(run(log, [['proven', '`npm test` is green']]).out, /result not seen/)
  assert.match(run(log, [['proven', 'src "wrote 999 rows"']]).out, /quote not seen/)
})
test('windows: Git Bash paths and drive paths name the same folder', { skip: process.platform !== 'win32' }, () => {
  CWD = 'C:\\work\\app'
  try {
    for (const host of ['claude', 'qwen']) {
      const here = ['Bash', { command: 'cd /c/work/app && npm test' }, 'pass 10']; const row = [['proven', '`npm test` printed "pass 10"']]
      const good = run(write(host, [here]), row)
      assert.equal(good.code, 0, good.out); assert.doesNotMatch(good.out, /outside the project/)
      assert.match(run(write(host, [here, ['Edit', { file_path: 'c:\\work\\app\\src\\a.js', new_string: 'b' }, 'ok']]), row).out, /out of date: .*src\/a\.js/)
      assert.match(run(write(host, [here, ['Bash', { command: 'cp b.js /c/work/app/src/a.js' }]]), row).out, /May be out of date/)
      assert.match(run(write(host, [['Bash', { command: 'cd /d/copy && npm test' }, 'pass 10']]), row).out, /outside the project/)
    }
  } finally { CWD = '/work/app' }
})
