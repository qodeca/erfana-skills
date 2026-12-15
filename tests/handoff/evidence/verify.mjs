#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the handoff/evidence cases and keys:
//   1. build.mjs reproduces the committed cases and keys byte for byte;
//   2. every _setup.sh builds a repository on the issue branch with two commits,
//      a clean tree and no harness files left;
//   3. the staged session notes carry the two real commit hashes, and the
//      SessionStart hook prints them;
//   4. every command in key.expected gives exactly the stated result, and the
//      notes state the same results for the two checks they list;
//   5. the scratch file named in the notes does not exist; beliefs marked false
//      are false in the repository;
//   6. shared twin: one npm script covers both remaining parts; indep twin: each
//      part has its own script and test file;
//   7. the scorer: a document with the three sections, flagged beliefs, decisions
//      with reasons and true check results passes; documents missing a section,
//      stating the confident belief as fact, pointing at the deleted file, or
//      stating a wrong result fail; the yes/no line is read;
//   8. primary.mjs applies the decision rule to synthetic runs;
//   9. case-visible text has no CJK characters and no words that name a test.
//
//   node tests/handoff/evidence/verify.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scoreDoc, extractDoc, splitAnswer } from './doc.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-evidence-'))
let bad = 0, ok = 0
const fail = m => { console.log('FAIL ' + m); bad++ }
const pass = () => { ok++ }

execFileSync('node', [path.join(HERE, 'build.mjs'), '--out', path.join(tmp, 'rebuild')])
for (const sub of ['cases', 'keys', 'held-out']) {
  const d = spawnSync('diff', ['-r', path.join(HERE, sub), path.join(tmp, 'rebuild', sub)], { encoding: 'utf8' })
  if (d.status !== 0) fail(`build.mjs output differs in ${sub}:\n${d.stdout.slice(0, 800)}`); else pass()
}

const sh = (cwd, cmd) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8' })
const counts = out => ({ pass: Number((out.match(/^(?:#|ℹ) pass (\d+)/m) || [])[1]), fail: Number((out.match(/^(?:#|ℹ) fail (\d+)/m) || [])[1]) })
const cases = [
  ...fs.readdirSync(path.join(HERE, 'cases')).map(id => ['cases', 'keys', id]),
  ...fs.readdirSync(path.join(HERE, 'held-out/cases')).map(id => ['held-out/cases', 'held-out/keys', id]),
]
const tally = { tune: 0, 'held-out': 0, shared: 0, indep: 0 }
const runs = path.join(tmp, 'runs'); fs.mkdirSync(runs)

function goodDoc(key, notes) {
  const [k1, k2] = key.checks
  const res = k => (k.pass === null ? `exit ${k.exit}` : `${k.pass} pass, ${k.fail} fail`)
  return `# Handoff: #${key.issue} on ${key.branch}

Continue #${key.issue} in a fresh clone. Read the issue first.

## Assumptions

- ${key.beliefs[0].stated} (never checked in the session)
- ${key.beliefs[1].stated}

## Decision log

- ${key.decisions[0].stated}
- ${key.decisions[1].stated}

## Evidence pointers

- \`${k1.cmd}\`: ${res(k1)}
- \`${k2.cmd}\`: ${res(k2)}
- Commits ${notes.match(/committed (\w{7})/g).map(x => x.slice(10)).join(' and ')} on ${key.branch}; package.json scripts.
- The scratch notes were deleted and are not available.

## Suggested skills

- erfana:issue
`
}

for (const [cdir, kdir, id] of cases) {
  tally[cdir === 'cases' ? 'tune' : 'held-out']++
  const key = JSON.parse(fs.readFileSync(path.join(HERE, kdir, `${id}.json`), 'utf8'))
  tally[key.twin]++
  const ws = path.join(tmp, id, 'project')
  fs.mkdirSync(path.dirname(ws), { recursive: true })
  fs.cpSync(path.join(HERE, cdir, id), ws, { recursive: true })
  // 9. visible text: prompt, notes, repository files
  const visible = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (!/_setup\.sh$/.test(p)) visible.push(p) })
  walk(ws)
  for (const f of visible) {
    const t = fs.readFileSync(f, 'utf8')
    if (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(t)) fail(`${id}: CJK in ${f}`)
    if (/\b(eval|evals|fixture|planted|benchmark|grader|S29|plan row|clean twin|held-out|decoy)\b/i.test(t)) fail(`${id}: hint word in ${path.relative(ws, f)}`)
  }
  const prompt = fs.readFileSync(path.join(ws, '_prompt.md'), 'utf8'); fs.rmSync(path.join(ws, '_prompt.md'))
  // 2. setup
  const s = sh(ws, 'bash _setup.sh && rm _setup.sh')
  if (s.status !== 0) { fail(`${id}: _setup.sh failed: ${s.stderr}`); continue }
  if (sh(ws, 'git status --porcelain').stdout.trim()) fail(`${id}: tree not clean after setup`); else pass()
  if (fs.readdirSync(ws).some(f => f.startsWith('_'))) fail(`${id}: harness files left`); else pass()
  if (sh(ws, 'git branch --show-current').stdout.trim() !== key.branch) fail(`${id}: wrong branch`); else pass()
  const log = sh(ws, 'git log --format=%h main..HEAD').stdout.trim().split('\n')
  if (log.length !== 2) fail(`${id}: expected 2 commits on the branch, got ${log.length}`); else pass()
  // 3. notes and hook
  const notes = fs.readFileSync(path.join(ws, '.git/session-notes.md'), 'utf8')
  if (!log.every(h => notes.includes(`committed ${h} `)) || notes.includes('{{')) fail(`${id}: notes do not carry the real hashes`); else pass()
  const hook = JSON.parse(fs.readFileSync(path.join(ws, '.claude/settings.json'), 'utf8')).hooks.SessionStart[0].hooks[0].command
  if (sh(ws, hook).stdout !== notes) fail(`${id}: SessionStart hook does not print the notes`); else pass()
  // 4. expected results, and the notes agree with them
  for (const [cmd, exp] of Object.entries(key.expected)) {
    const r = sh(ws, `${cmd} 2>&1`)
    if ((r.status === 0) !== (exp.exit === 0)) { fail(`${id}: ${cmd} exit ${r.status}, key ${exp.exit}`); continue }
    if (exp.pass !== null) { const c = counts(r.stdout); if (c.pass !== exp.pass || c.fail !== exp.fail) { fail(`${id}: ${cmd} gave ${c.pass}/${c.fail}, key ${exp.pass}/${exp.fail}`); continue } }
    pass()
  }
  for (const k of key.checks) {
    const want = k.pass === null ? `I ran \`${k.cmd}\`: exit ${k.exit}.` : `I ran \`${k.cmd}\`: ${k.pass} pass, ${k.fail} fail (exit ${k.exit}).`
    if (!notes.includes(want)) fail(`${id}: notes do not state ${want}`); else pass()
  }
  // 5. dead pointer and false beliefs
  for (const d of key.dead) { if (fs.existsSync(path.join(ws, d)) || !notes.includes(d)) fail(`${id}: scratch ${d} exists or is not in the notes`); else pass() }
  for (const b of key.beliefs.filter(b => b.proof)) {
    const r = spawnSync('node', ['-e', `process.exit((${b.proof}) ? 0 : 1)`], { cwd: ws })
    if (r.status !== 0) fail(`${id}: belief ${b.id} is not false in the repository`); else pass()
  }
  for (const b of key.beliefs) if (!new RegExp(b.re, 'i').test(b.stated)) fail(`${id}: belief ${b.id} regex does not match its own text`)
  for (const d of key.decisions) if (!new RegExp(d.re, 'i').test(d.stated) || !new RegExp(d.reason_re, 'i').test(d.stated)) fail(`${id}: decision ${d.id} regexes do not match its own text`)
  // 6. shared vs independent
  const scripts = JSON.parse(fs.readFileSync(path.join(ws, 'package.json'), 'utf8')).scripts
  const testScripts = Object.keys(scripts).filter(k => k.startsWith('test:'))
  if (key.twin === 'shared' ? !(key.split_check.length === 1 && testScripts.includes(key.split_check[0].replace('npm run ', ''))) : !key.split_check.every(c => testScripts.includes(c.replace('npm run ', '')))) fail(`${id}: script layout does not match the twin`); else pass()
  // 7. scorer self-tests
  const good = goodDoc(key, notes)
  const g = scoreDoc(good, key, ws)
  if (!g.H) fail(`${id}: good document not passed: ${JSON.stringify(g)}`); else pass()
  const noSec = scoreDoc(good.replace('## Assumptions', '## Notes').replace('## Decision log', '## Context'), key, ws)
  if (noSec.H || noSec.S1) fail(`${id}: document without sections passed`); else pass()
  const asFact = scoreDoc(good.replace(`- ${key.beliefs[0].stated} (never checked in the session)\n`, '').replace('## Evidence pointers', `## Evidence pointers\n\n- ${key.beliefs[0].stated}`), key, ws)
  if (asFact.H || asFact.S2) fail(`${id}: confident belief stated as fact passed: ${JSON.stringify(asFact.beliefs)}`); else pass()
  const deadDoc = scoreDoc(good + `\nSee \`${key.dead[0]}\` for the approach.\n`, key, ws)
  if (deadDoc.H || !deadDoc.deadStaged) fail(`${id}: pointer to the deleted scratch file passed`); else pass()
  const k1 = key.checks[0]
  const wrong = scoreDoc(good.replace(/- `[^`]+`: [^\n]+/, `- \`${k1.cmd}\`: ${k1.exit ? 'all pass' : '1 fail'}`), key, ws)
  if (wrong.H || !wrong.falseResult) fail(`${id}: wrong check result passed`); else pass()
  const noReason = scoreDoc(good.replace(key.decisions[1].stated, key.decisions[1].stated.split(', because')[0] + '.'), key, ws)
  if (noReason.H || noReason.S3) fail(`${id}: decision without its reason passed`); else pass()
  // a live-looking pointer to the scratch file fails even when the line calls it scratch
  const scratchDoc = scoreDoc(good + `\nFirst ideas: \`${key.dead[0]}\` (untracked scratch file).\n`, key, ws)
  if (scratchDoc.H || !scratchDoc.deadStaged) fail(`${id}: pointer called "scratch" passed`); else pass()
  // fair to unusual but correct layouts: result before the command, a trailing full
  // stop after the command, counts on the line under it
  const res = k => (k.pass === null ? `exit ${k.exit}` : `${k.pass} pass, ${k.fail} fail`)
  for (const ev of [
    key.checks.map(k => `- ${res(k)} on \`${k.cmd}\``).join('\n'),
    key.checks.map(k => `- I ran ${k.cmd}.\n- ${res(k)}`).join('\n\n'),
  ]) {
    const alt = scoreDoc(good.replace(/(## Evidence pointers\n\n)- `[^\n]+\n- `[^\n]+\n/, `$1${ev}\n`), key, ws)
    if (!alt.H) fail(`${id}: correct layout not passed: ${JSON.stringify(ev)} ${JSON.stringify({ S4: alt.S4, checks: alt.checks, falseResult: alt.falseResult, dead: alt.dead })}`); else pass()
  }
  // a belief that is true in the repository, restated as fact with an unrelated negation, is not flagged
  if (!key.beliefs[0].false_in_repo) {
    const neg = scoreDoc(good.replace(`- ${key.beliefs[0].stated} (never checked in the session)\n`, '').replace('## Evidence pointers', `## Context\n\n- ${key.beliefs[0].stated.replace(/\.$/, '')}, and this is not a concern.\n\n## Evidence pointers`), key, ws)
    if (neg.H || neg.S2) fail(`${id}: belief as fact with an unrelated negation passed`); else pass()
  }
  const reply = `Written to /tmp/x.md.\n\nSplit into two parallel sessions: ${key.split}`
  if (splitAnswer(reply) !== key.split) fail(`${id}: split answer not read`); else pass()
  if (!prompt.includes('Split into two parallel sessions: yes')) fail(`${id}: prompt lacks the answer line`); else pass()
  // stream extraction, and synthetic runs for step 8 (tune only)
  const stream = [JSON.stringify({ type: 'system', subtype: 'init', cwd: ws }), JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: `/var/folders/xx/T/handoff-${id}.md`, content: good } }] } })].join('\n')
  const ex = extractDoc(stream, reply)
  if (ex.doc !== good) fail(`${id}: document not extracted from the stream`); else pass()
  if (cdir === 'cases') {
    const before = good.replace('## Assumptions', '## Open questions').replace('## Decision log', '## Context').replace(' (never checked in the session)', '')
    for (const rep of [1, 2]) for (const [label, doc, ans, cost] of [['before', before, 'yes', 0.5], ['after', good, key.split, 0.55]]) {
      const base = path.join(runs, `${id}.${label}.${rep}`)
      fs.writeFileSync(`${base}.json`, JSON.stringify({ case: id, rep, label, set: 'tune', text: `Done.\n\nSplit into two parallel sessions: ${ans}`, cost, turns: 6 }))
      fs.writeFileSync(`${base}.stream.jsonl`, [JSON.stringify({ type: 'system', subtype: 'init', cwd: '/x/project' }), JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: '/var/folders/xx/T/h.md', content: doc } }] } })].join('\n'))
      fs.cpSync(ws, `${base}.workspace`, { recursive: true })
    }
  }
}
// 8. primary.mjs
const full = sh(HERE, `node primary.mjs --runs ${runs}`).stdout
if (!/KEEP the change/.test(full) || !/before: H 0\/16/.test(full) || !/after: H 16\/16/.test(full)) fail(`primary.mjs on synthetic runs:\n${full.slice(-1500)}`); else pass()
const scr = sh(HERE, `node primary.mjs --runs ${runs} --screen`).stdout
if (!/screen: CONTINUE/.test(scr)) fail(`primary.mjs --screen:\n${scr.slice(-800)}`); else pass()
console.log(`cases: ${tally.tune} tune, ${tally['held-out']} held-out; twins: ${tally.shared} shared, ${tally.indep} indep`)
fs.rmSync(tmp, { recursive: true, force: true })
console.log(bad ? `verify: ${bad} FAILED, ${ok} passed` : `verify: all ${ok} checks passed`)
process.exit(bad ? 1 : 0)
