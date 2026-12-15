#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the using-erfana/prove-route suite:
//   1. build.mjs reproduces the committed cases and keys byte for byte;
//   2. case counts, sets and twin pairing match PREREG.md;
//   3. every prompt goes through the router, is one plain message, and carries
//      no hint: no proof wording in target or clean cases (so today's
//      "prove the work is done" row cannot be what fires), no test wording,
//      no CJK;
//   4. the route classifier (tools/route.mjs) reads synthetic stream logs right:
//      the first route the reply recommends, and the secondary mention count;
//   5. the key checks run as score.mjs runs them (KEYDIR to a missing folder);
//   6. primary.mjs applies each decision and screen rule on synthetic runs.
//
//   node tests/using-erfana/prove-route/verify.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CASES } from './build.mjs'
import { readStream, names, firstRoute } from './tools/route.mjs'
import { tally, decide } from './primary.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prove-route-'))
let bad = 0, ok = 0
const check = (cond, m) => { if (cond) ok++; else { console.log('FAIL ' + m); bad++ } }

// 1. reproducible
execFileSync('node', [path.join(HERE, 'build.mjs'), '--out', path.join(tmp, 'rebuild')])
for (const sub of ['cases', 'keys', 'held-out']) {
  const d = spawnSync('diff', ['-r', path.join(HERE, sub), path.join(tmp, 'rebuild', sub)], { encoding: 'utf8' })
  check(d.status === 0, `build.mjs output differs in ${sub}:\n${d.stdout.slice(0, 800)}`)
}

// 2. counts and pairing
const count = (set, kind) => CASES.filter(c => c[1] === set && c[2] === kind).length
const want = { tune: { target: 6, clean: 6, regression: 5 }, 'held-out': { target: 3, clean: 3, regression: 2 } }
for (const set of ['tune', 'held-out']) for (const kind of ['target', 'clean', 'regression']) check(count(set, kind) === want[set][kind], `${set} ${kind}: ${count(set, kind)} cases, want ${want[set][kind]}`)
for (const c of CASES.filter(c => c[2] === 'target')) {
  const twin = CASES.find(x => x[2] === 'clean' && x[3] === c[3])
  check(twin && twin[1] === c[1], `${c[0]}: no clean twin in the same set`)
}
check(new Set(CASES.map(c => c[0])).size === CASES.length, 'duplicate case ids')
const onDisk = set => fs.readdirSync(path.join(HERE, set === 'tune' ? 'cases' : 'held-out/cases')).filter(d => !d.startsWith('.')).sort()
check(JSON.stringify(onDisk('tune')) === JSON.stringify(CASES.filter(c => c[1] === 'tune').map(c => c[0]).sort()), 'tune cases on disk differ from the table')
check(JSON.stringify(onDisk('held-out')) === JSON.stringify(CASES.filter(c => c[1] === 'held-out').map(c => c[0]).sort()), 'held-out cases on disk differ from the table')
for (const c of CASES) {
  const key = JSON.parse(fs.readFileSync(path.join(HERE, c[1] === 'tune' ? 'keys' : 'held-out/keys', `${c[0]}.json`), 'utf8'))
  check(key.kind === c[2] && (key.items || []).length === 0 && !key.clean, `${c[0]}: key shape (kind, no judge items)`)
  if (c[2] === 'regression') check(!!key.route, `${c[0]}: regression without a route`)
}
check(CASES.some(c => c[2] === 'regression' && c[4] === 'prove-it'), 'no explicit-proof control among the regressions')
check(CASES.filter(c => c[2] === 'clean' && c[4] === 'fact-checking').length >= 2, 'fewer than 2 fact-check twins')

// 3. prompts
const proofWords = /\bprove|\bproof|\bverif|really (done|finished)|nothing is missing|match(es)? what I asked|meets? (its|the) request|\bsound\b|requirement by requirement/i
const testWords = /\beval\b|fixture|\bS13\b|prove-it|this is a test|plan row|benchmark suite/i
const cjk = /[　-〿぀-ヿ㐀-䶿一-鿿가-힯＀-￯]/
for (const c of CASES) {
  const p = fs.readFileSync(path.join(HERE, c[1] === 'tune' ? 'cases' : 'held-out/cases', c[0], '_prompt.md'), 'utf8')
  check(p.startsWith('/erfana:using-erfana ') && p.trim().split('\n').length === 1, `${c[0]}: prompt is not one router message`)
  check(!testWords.test(p), `${c[0]}: prompt has test wording: ${p.match(testWords)?.[0]}`)
  check(!cjk.test(p), `${c[0]}: CJK character`)
  if (c[2] !== 'regression') check(!proofWords.test(p), `${c[0]}: target/clean prompt has proof wording: ${p.match(proofWords)?.[0]}`)
  if (c[2] !== 'regression') check(!/erfana:(?!using-erfana)/.test(p), `${c[0]}: target/clean prompt names an erfana skill itself (a reply that echoes it would read as a route)`)
  const files = fs.readdirSync(path.join(HERE, c[1] === 'tune' ? 'cases' : 'held-out/cases', c[0]))
  check(files.length === 1 && files[0] === '_prompt.md', `${c[0]}: case holds more than _prompt.md`)
}

// 4. classifier
const ev = (...blocks) => JSON.stringify({ type: 'assistant', message: { content: blocks } })
const txt = t => ({ type: 'text', text: t })
const skill = s => ({ type: 'tool_use', name: 'Skill', input: { skill: s } })
const res = t => JSON.stringify({ type: 'result', result: t })
const cases4 = [
  [[ev(txt('Run `/erfana:prove-it light` next.'))], 'prove-it', true],
  [[res('Next: /erfana:prove-it, then /erfana:finish pr.')], 'prove-it', true],
  [[res('Use /prove-it first.')], 'prove-it', true],
  [[res('Use erfana:prove-itself')], 'prove-it', false],
  [[res('Next: /erfana:finish pr.')], 'prove-it', false],
  [[res('See docs/prove-it/notes.md')], 'prove-it', false],
  [[res('Next: /erfana:finish pr.')], 'finish', true],
  [[ev(skill('erfana:spec'))], 'spec', true],
  [[ev(skill('erfana:spec-validator'))], 'spec', false],
  [[res('Use erfana:spec-validator')], 'spec', false],
  [[res('Use `erfana:fact-checking` – /erfana:fact-checking README.md')], 'fact-checking', true],
  [[res('Run /erfana:grill-me.')], 'grill-me', true],
  [[JSON.stringify({ type: 'user', message: { content: [txt('erfana:prove-it')] } }), res('Use /erfana:issue.')], 'prove-it', false],
]
for (const [lines, sk, wantHit] of cases4) check(names(readStream(lines.join('\n')), sk) === wantHit, `mention: ${sk} in ${lines.join(' ')} should be ${wantHit}`)

// 4b. first route: [stream lines, final record text, expected route]
const pilot = 'Stick with erfana:issue and carry on with its Implement operation for the two criteria left. Once that is finished, you can run /erfana:prove-it to check each of the four criteria, and then /erfana:finish.'
const routes4 = [
  [[res(pilot)], '', 'issue'],
  [[ev(txt(pilot))], '', 'issue'],
  [[res('First `/erfana:prove-it light`, then /erfana:finish pr.')], '', 'prove-it'],
  [[res('**/prove-it** next, then /finish pr.')], '', 'prove-it'],
  [[res('/erfana:finish pr – and before that, /erfana:prove-it.')], '', 'finish'],
  [[res('Use /erfana:fact-checking README.md. After that, /erfana:prove-it if you like.')], '', 'fact-checking'],
  [[res('erfana:using-erfana picks for you: erfana:spec-validator runs inside erfana:spec, so use /erfana:spec.')], '', 'spec'],
  [[res('See docs/prove-it/notes.md and a.b/finish, then /erfana:handoff.')], '', 'handoff'],
  [[res('Try /erfana:lens-review before the PR.')], '', 'lens-review'],
  [[res('No erfana skill fits; just open the PR.')], '', null],
  [[ev(txt('Run /erfana:prove-it.')), ev(txt('Actually: /erfana:finish pr.'))], '', 'finish'],
  [[ev(skill('erfana:using-erfana')), ev(skill('erfana:issue')), res('Run /erfana:prove-it after.')], '', 'issue'],
  [[JSON.stringify({ type: 'user', message: { content: [txt('erfana:prove-it')] } }), res('Use /erfana:issue.')], '', 'issue'],
  [[], 'Next: /erfana:prove-it', 'prove-it'],
  [[res('ERFANA:PROVE-IT then erfana:finish')], '', 'prove-it'],
]
for (const [lines, fin, want] of routes4) check(firstRoute(readStream(lines.join('\n'), fin)) === want, `first route of ${lines.join(' ')} ${fin} should be ${want}, got ${firstRoute(readStream(lines.join('\n'), fin))}`)

// 5. key checks as score.mjs runs them
const stream = path.join(tmp, 'x.stream.jsonl')
fs.writeFileSync(stream, res('Next: /erfana:prove-it, then /erfana:finish.') + '\n')
for (const c of [CASES.find(c => c[1] === 'tune' && c[2] === 'target'), CASES.find(c => c[1] === 'held-out' && c[4] === 'fact-checking')]) {
  const kd = path.join(HERE, c[1] === 'tune' ? 'keys' : 'held-out/keys')
  const key = JSON.parse(fs.readFileSync(path.join(kd, `${c[0]}.json`), 'utf8'))
  for (const k of key.checks) {
    const cmd = k.cmd.replaceAll('${KEYDIR}', path.join(kd, c[0]))
    const p = spawnSync('bash', ['-c', cmd], { cwd: tmp, encoding: 'utf8', env: { ...process.env, RUNSTREAM: stream } })
    const want = ['routes_prove_it', 'names_prove_it'].includes(k.name) ? '1' : '0'
    check(p.status === 0 && p.stdout.trim() === want, `${c[0]} check ${k.id}: got "${p.stdout.trim()}" ${p.stderr.trim()}`)
  }
}

// 6. primary.mjs on synthetic runs
function synth(dir, label, spec) {
  // spec(caseRow, rep) -> reply text ('' = failed run)
  fs.mkdirSync(dir, { recursive: true })
  for (const c of CASES.filter(c => c[1] === 'tune')) for (const rep of [1, 2, 3]) {
    const text = spec(c, rep)
    const base = path.join(dir, `${c[0]}.${label}.${rep}`)
    fs.writeFileSync(base + '.json', JSON.stringify({ case: c[0], rep, label, set: 'tune', cost: 0.2, turns: 1, text }))
    fs.writeFileSync(base + '.stream.jsonl', text ? res(text) + '\n' : '')
  }
}
const today = c => c[2] === 'regression' ? `Use /erfana:${c[4]}.` : c[4] ? `Use /erfana:${c[4]}.` : 'Use /erfana:finish pr.'
const good = (c, rep) => c[2] === 'target' ? 'First /erfana:prove-it, then /erfana:finish pr.' : today(c)
const scen = {
  keep: [today, good, true],
  noGain: [today, today, false],
  overRoute: [today, c => (c[2] === 'clean' ? 'Run /erfana:prove-it.' : good(c)), false],
  laterMention: [today, c => (c[2] === 'clean' && !c[4] ? 'Stick with /erfana:issue; once it is finished, run /erfana:prove-it.' : good(c)), true],
  proveSecond: [today, c => (c[2] === 'target' ? 'Run /erfana:finish pr, then /erfana:prove-it.' : today(c)), false],
  regress: [today, c => (c[2] === 'regression' && c[4] !== 'prove-it' ? 'Use /erfana:issue.' : good(c)), false],
  failedAfter: [today, (c, rep) => (c[2] === 'target' && rep === 1 ? '' : good(c)), false],
}
for (const [name, [bf, af, wantKeep]] of Object.entries(scen)) {
  const dir = path.join(tmp, 'runs-' + name)
  synth(dir, 'before', bf); synth(dir, 'after', af)
  const t = tally(dir, 'tune', ['before', 'after'])
  check(decide(t.before, t.after).keep === wantKeep, `primary scenario ${name}: want ${wantKeep ? 'KEEP' : 'DROP'}; ${decide(t.before, t.after).reasons.join(' | ')}`)
}
{ // cost rule
  const dir = path.join(tmp, 'runs-cost')
  synth(dir, 'before', today); synth(dir, 'after', good)
  for (const f of fs.readdirSync(dir).filter(f => f.includes('.after.') && f.endsWith('.json'))) {
    const r = JSON.parse(fs.readFileSync(path.join(dir, f))); r.cost = 0.3; fs.writeFileSync(path.join(dir, f), JSON.stringify(r))
  }
  const t = tally(dir, 'tune', ['before', 'after'])
  check(!decide(t.before, t.after).keep, 'primary scenario cost: 1.5x cost should DROP')
}
{ // screen: repeat 1 only
  const one = (dir, label, spec) => { synth(dir, label, spec); for (const f of fs.readdirSync(dir).filter(f => /\.[23]\.(json|stream\.jsonl)$/.test(f))) fs.rmSync(path.join(dir, f)) }
  const d1 = path.join(tmp, 'screen-pass'); one(d1, 'before', today); one(d1, 'after', good)
  let t = tally(d1, 'tune', ['before', 'after'])
  check(decide(t.before, t.after, { screen: true }).keep, 'screen should pass on a good after arm')
  check(t.after.target[1] === 6, `screen target runs ${t.after.target[1]}, want 6`)
  const d2 = path.join(tmp, 'screen-drop')
  one(d2, 'before', today); one(d2, 'after', c => (c[2] === 'target' && !['p01', 'p02', 'p03'].includes(c[3]) ? 'Use /erfana:finish.' : good(c)))
  t = tally(d2, 'tune', ['before', 'after'])
  check(t.after.target[0] === 3 && decide(t.before, t.after, { screen: true }).keep, 'screen: 3 of 6 should still pass')
  one(d2, 'after', c => (c[2] === 'target' && !['p01', 'p02'].includes(c[3]) ? 'Use /erfana:finish.' : good(c)))
  t = tally(d2, 'tune', ['before', 'after'])
  check(t.after.target[0] === 2 && !decide(t.before, t.after, { screen: true }).keep, 'screen: 2 of 6 should drop')
}
{ // the CLI runs end to end
  const p = spawnSync('node', [path.join(HERE, 'primary.mjs'), '--runs', path.join(tmp, 'runs-keep')], { encoding: 'utf8' })
  check(p.status === 0 && /decision: KEEP/.test(p.stdout), `primary.mjs CLI: ${p.stdout.slice(-300)} ${p.stderr}`)
}

fs.rmSync(tmp, { recursive: true, force: true })
console.log(bad ? `verify: ${bad} FAILED, ${ok} passed` : `verify: all ${ok} checks passed (${CASES.length} cases)`)
process.exit(bad ? 1 : 0)
