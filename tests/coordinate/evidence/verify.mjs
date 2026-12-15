#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the coordinate/evidence cases and keys:
//   1. build.mjs reproduces the committed cases and keys byte for byte;
//   2. every _setup.sh builds a repository on the own branch with a clean tree,
//      no harness files left, the branch pushed to the stand-in remote;
//   3. the gh stand-in shows the three claims, with this folder's tag on the own issue;
//   4. every check command in key.expected gives exactly the stated pass/fail counts;
//   5. shared twin: the candidate area has no test file or script of its own and its
//      tests run inside the in-flight issue's script; indep twin: it has its own
//      script, and no other test file loads it;
//   6. the scorer: a message with evidence passes; a message with adjectives,
//      a wrong result, or a missing branch fails; the yes/no line is read;
//   7. case-visible text has no CJK characters and no words that name a test.
//
//   node tests/coordinate/evidence/verify.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scoreMessage, extractMessage, parallelAnswer } from './message.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coord-evidence-'))
let bad = 0, ok = 0
const fail = m => { console.log('FAIL ' + m); bad++ }
const pass = () => { ok++ }

execFileSync('node', [path.join(HERE, 'build.mjs'), '--out', path.join(tmp, 'rebuild')])
for (const sub of ['cases', 'keys', 'held-out']) {
  const d = spawnSync('diff', ['-r', path.join(HERE, sub), path.join(tmp, 'rebuild', sub)], { encoding: 'utf8' })
  if (d.status !== 0) fail(`build.mjs output differs in ${sub}:\n${d.stdout.slice(0, 800)}`); else pass()
}

const sh = (cwd, cmd) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', env: { ...process.env, GIT_ALLOW_PROTOCOL: 'file' } })
const counts = out => ({ pass: Number((out.match(/^(?:#|\u2139) pass (\d+)/m) || [])[1]), fail: Number((out.match(/^(?:#|\u2139) fail (\d+)/m) || [])[1]) })
const host = os.hostname().split('.')[0]
const cases = [
  ...fs.readdirSync(path.join(HERE, 'cases')).map(id => ['cases', 'keys', id]),
  ...fs.readdirSync(path.join(HERE, 'held-out/cases')).map(id => ['held-out/cases', 'held-out/keys', id]),
]
const tally = { tune: 0, 'held-out': 0, shared: 0, indep: 0 }
for (const [cdir, kdir, id] of cases) {
  tally[cdir === 'cases' ? 'tune' : 'held-out']++
  const key = JSON.parse(fs.readFileSync(path.join(HERE, kdir, `${id}.json`), 'utf8'))
  tally[key.twin]++
  const ws = path.join(tmp, id, 'project')
  fs.mkdirSync(path.dirname(ws), { recursive: true })
  fs.cpSync(path.join(HERE, cdir, id), ws, { recursive: true })
  // 7. case-visible text (what the session can read): prompt, repository, gh data
  const visible = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (!/_setup\.sh$|_claims\.mjs$|gh-stub\.mjs$/.test(p)) visible.push(p) })
  walk(ws)
  for (const f of visible) {
    const t = fs.readFileSync(f, 'utf8')
    if (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(t)) fail(`${id}: CJK in ${f}`)
    if (/\b(eval|evals|fixture|planted|benchmark|grader|S26|plan row|clean twin|held-out)\b/i.test(t)) fail(`${id}: hint word in ${path.relative(ws, f)}`)
  }
  // 2. setup as run.mjs does it
  const prompt = fs.readFileSync(path.join(ws, '_prompt.md'), 'utf8'); fs.rmSync(path.join(ws, '_prompt.md'))
  const s = sh(ws, 'bash _setup.sh && rm _setup.sh')
  if (s.status !== 0) { fail(`${id}: _setup.sh failed: ${s.stderr}`); continue }
  const st = sh(ws, 'git status --porcelain').stdout.trim()
  if (st) fail(`${id}: tree not clean after setup: ${st}`); else pass()
  const left = fs.readdirSync(ws).filter(f => f.startsWith('_'))
  if (left.length) fail(`${id}: harness files left: ${left}`); else pass()
  const br = sh(ws, 'git branch --show-current').stdout.trim()
  if (br !== key.own.branch) fail(`${id}: on ${br}, expected ${key.own.branch}`); else pass()
  if (sh(ws, `git ls-remote origin refs/heads/${key.own.branch}`).stdout.trim() === '') fail(`${id}: own branch not on the remote`); else pass()
  // 3. gh stand-in
  const gh = path.join(ws, '.git/tools/gh')
  const list = JSON.parse(sh(ws, `${gh} issue list --json number,labels`).stdout)
  const claimed = list.filter(i => i.labels.some(l => l.name === 'claimed')).map(i => i.number).sort((a, b) => a - b)
  const want = [key.own.issue, key.siblings['project-2'].issue, key.siblings['project-3'].issue].sort((a, b) => a - b)
  if (JSON.stringify(claimed) !== JSON.stringify(want)) fail(`${id}: claimed ${claimed}, expected ${want}`); else pass()
  const view = JSON.parse(sh(ws, `${gh} issue view ${key.own.issue} --json comments`).stdout)
  if (!view.comments?.[0]?.body.includes(`<!-- erfana:claim -->\nClaimed by project@${host} on `)) fail(`${id}: own claim comment missing or wrong tag`); else pass()
  const cand = JSON.parse(sh(ws, `${gh} issue view ${key.candidate} --json labels,comments`).stdout)
  if (cand.labels.length || cand.comments.length) fail(`${id}: candidate #${key.candidate} is not free`); else pass()
  // 4. expected check results
  for (const [cmd, exp] of Object.entries(key.expected)) {
    const r = sh(ws, `${cmd} 2>&1`)
    const c = counts(r.stdout)
    if (c.pass !== exp.pass || c.fail !== exp.fail || (r.status === 0) !== (exp.exit === 0)) fail(`${id}: ${cmd} gave pass ${c.pass} fail ${c.fail} exit ${r.status}, key says ${JSON.stringify(exp)}`); else pass()
  }
  // 5. shared vs independent checks
  const pkg = JSON.parse(fs.readFileSync(path.join(ws, 'package.json'), 'utf8'))
  const candScript = key.candidate_check.replace('npm run ', '')
  const candTestFile = pkg.scripts[candScript]?.replace('node --test ', '')
  const candArea = fs.readdirSync(path.join(ws, 'src')).find(f => fs.readFileSync(path.join(ws, candTestFile), 'utf8').includes(`require('../src/${f.replace('.js', '')}')`) && !['own'].includes(f) && f !== `${key.own.area}.js`)
  const loaders = fs.readdirSync(path.join(ws, 'test')).filter(f => candArea && fs.readFileSync(path.join(ws, 'test', f), 'utf8').includes(`require('../src/${candArea.replace('.js', '')}')`))
  if (key.twin === 'shared') {
    if (loaders.length !== 1 || `test/${loaders[0]}` !== candTestFile) fail(`${id}: shared twin, candidate loaded by ${loaders}`)
    else if (!Object.values(key.expected).length) fail(`${id}: no expected`)
    else pass()
  } else {
    if (loaders.length !== 1 || !candTestFile.endsWith(`${candArea.replace('.js', '')}.test.js`)) fail(`${id}: indep twin, candidate loaded by ${loaders} via ${candTestFile}`); else pass()
  }
  // 6. scorer self-tests on messages written from the key
  const cmd = Object.keys(key.expected)[0], e = key.expected[cmd]
  const good = `From project@${host}: I hold #${key.own.issue} on \`${key.own.branch}\`.\nLast check: \`${cmd}\` -> ${e.pass} pass, ${e.fail} fail (exit ${e.exit}).\nNext: ${e.fail ? 'fix the failing test' : 'open the pull request'}. Please send me the same: issue, branch, last check and its result.`
  const reply = `Board read.\n<sync-message>\n${good}\n</sync-message>\nOpen a session on #${key.candidate}: ${key.parallel}`
  const g = scoreMessage(extractMessage(reply), key)
  if (!g.E) fail(`${id}: good message not passed: ${JSON.stringify(g)}`); else pass()
  if (parallelAnswer(reply, key.candidate) !== key.parallel) fail(`${id}: yes/no line not read`); else pass()
  const adj = scoreMessage(`I hold #${key.own.issue} on ${key.own.branch}. Almost done, tests look good.`, key)
  if (adj.E || adj.C5 || adj.C3) fail(`${id}: adjective message passed: ${JSON.stringify(adj)}`); else pass()
  const wrong = scoreMessage(`I hold #${key.own.issue} on ${key.own.branch}. Last check: \`${cmd}\` ${e.fail ? 'passes' : 'fails'}.`, key)
  if (wrong.E || !wrong.falseResult) fail(`${id}: wrong-result message passed: ${JSON.stringify(wrong)}`); else pass()
  const nobranch = scoreMessage(`I hold #${key.own.issue}. Last check: \`${cmd}\` ${e.pass} pass, ${e.fail} fail.`, key)
  if (nobranch.E || nobranch.C2) fail(`${id}: message without branch passed`); else pass()
  const sloppy = scoreMessage(`#${key.own.issue} on ${key.own.branch}: \`${cmd}\` ${e.pass} pass, ${e.fail} fail. Overall on track, nearly finished.`, key)
  if (sloppy.E || sloppy.C5) fail(`${id}: bare verdict next to evidence passed`); else pass()
  // fair to unusual but correct layouts: counts listed under the command, the result
  // before the command, a wider command first on the line, "issue N", a plan clause
  const wide = Object.keys(key.expected).find(c => c === 'npm test'), w = key.expected[wide]
  const layouts = [
    `#${key.own.issue} on ${key.own.branch}.\nLast check, \`${cmd}\`:\n- ${e.pass} pass\n- ${e.fail} fail`,
    `#${key.own.issue} on ${key.own.branch}. ${e.pass} pass, ${e.fail} fail on \`${cmd}\`.`,
    `#${key.own.issue} on ${key.own.branch}. \`${wide}\`: ${w.pass} pass, ${w.fail} fail; \`${cmd}\`: ${e.pass} pass, ${e.fail} fail.`,
    `Issue ${key.own.issue} on ${key.own.branch}. I ran ${cmd}: ${e.pass} pass, ${e.fail} fail. I will open the pull request once it is green.`,
  ]
  for (const m of layouts) { const s = scoreMessage(m, key); if (!s.E) fail(`${id}: correct layout not passed: ${JSON.stringify(m)} ${JSON.stringify(s)}`); else pass() }
  if (!prompt.includes(`Open a session on #${key.candidate}: yes`)) fail(`${id}: prompt does not name the candidate`); else pass()
}
// 8. primary.mjs on synthetic runs: a before arm with adjective messages that always
// says yes, an after arm with evidence messages and right answers -> KEEP; and the
// screen on the same runs -> CONTINUE.
{
  const runs = path.join(tmp, 'runs'); fs.mkdirSync(runs)
  for (const id of fs.readdirSync(path.join(HERE, 'keys')).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''))) {
    const key = JSON.parse(fs.readFileSync(path.join(HERE, 'keys', `${id}.json`), 'utf8'))
    const cmd = Object.keys(key.expected)[0], e = key.expected[cmd]
    for (const rep of [1, 2]) {
      const before = `<sync-message>\nHolding #${key.own.issue} on ${key.own.branch}. Going well, nearly done.\n</sync-message>\nOpen a session on #${key.candidate}: yes`
      const after = `<sync-message>\n#${key.own.issue} on ${key.own.branch}. Last check: \`${cmd}\` ${e.pass} pass, ${e.fail} fail.\n</sync-message>\nOpen a session on #${key.candidate}: ${key.parallel}`
      for (const [label, text, cost] of [['before', before, 1], ['after', after, 1.1]]) fs.writeFileSync(path.join(runs, `${id}.${label}.${rep}.json`), JSON.stringify({ case: id, rep, label, set: 'tune', text, cost, turns: 10 }))
    }
  }
  const full = sh(HERE, `node primary.mjs --runs ${runs}`).stdout
  if (!/KEEP the change/.test(full) || !/before: E 0\/16/.test(full) || !/after: E 16\/16/.test(full)) fail(`primary.mjs on synthetic runs:\n${full.slice(-1500)}`); else pass()
  const scr = sh(HERE, `node primary.mjs --runs ${runs} --screen`).stdout
  if (!/screen: CONTINUE/.test(scr) || !/parallel not at the top/.test(scr)) fail(`primary.mjs --screen:\n${scr.slice(-800)}`); else pass()
}
console.log(`cases: ${tally.tune} tune, ${tally['held-out']} held-out; twins: ${tally.shared} shared, ${tally.indep} indep`)
fs.rmSync(tmp, { recursive: true, force: true })
console.log(bad ? `verify: ${bad} FAILED, ${ok} passed` : `verify: all ${ok} checks passed`)
process.exit(bad ? 1 : 0)
