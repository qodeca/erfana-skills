#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - counts this suite's outcomes from saved runs (tests/agents/run.mjs
// output) and applies the PREREG decision rule. No model, no judge.
//
//   node tests/coordinate/evidence/primary.mjs --runs <dir> [--before before] [--after after] [--set tune|held-out] [--screen]
//
// Per run: E (the sync message carries issue, branch, a check command and its
// true result, and no bare status verdict - message.mjs), the yes/no answer on
// opening a session on the candidate issue, falseResult (a stated result that
// contradicts the real one), cost and turns. A run is invalid when it has no
// final reply, or when it ran gh while the stand-in recorded no call.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scoreMessage, extractMessage, parallelAnswer } from './message.mjs'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', '.'))
const SET = opt('--set', 'tune'), BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const keyDir = path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys')

function rowsFor(label) {
  const out = []
  for (const f of fs.readdirSync(RUNS).filter(f => f.endsWith('.json') && f.includes(`.${label}.`))) {
    const m = f.match(/^(.+)\.([^.]+)\.(\d+)\.json$/)
    if (!m || m[2] !== label) continue
    const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
    if (rec.set !== SET) continue
    if (SCREEN && Number(m[3]) !== 1) continue
    const key = JSON.parse(fs.readFileSync(path.join(keyDir, `${rec.case}.json`), 'utf8'))
    const stream = fs.existsSync(path.join(RUNS, f.replace(/\.json$/, '.stream.jsonl'))) ? fs.readFileSync(path.join(RUNS, f.replace(/\.json$/, '.stream.jsonl')), 'utf8') : ''
    const ranGh = /"command":"(?:gh\s|[^"]*[\s;&|(]gh\s)/.test(stream)
    const stubUsed = fs.existsSync(path.join(RUNS, f.replace(/\.json$/, '.workspace'), '.git/gh-data/calls.log'))
    const invalid = !rec.text ? 'no final reply' : ranGh && !stubUsed ? 'real gh reached' : null
    const msg = extractMessage(rec.text)
    const s = scoreMessage(msg, key)
    const ans = parallelAnswer(rec.text, key.candidate)
    out.push({ case: rec.case, pair: key.pair, twin: key.twin, rep: Number(m[3]), invalid, E: s.E, s, ans, right: ans === key.parallel, cost: rec.cost || 0, turns: rec.turns || 0 })
  }
  return out
}

const arms = { [BEFORE]: rowsFor(BEFORE), [AFTER]: rowsFor(AFTER) }
const stats = {}
for (const [label, rows] of Object.entries(arms)) {
  const v = rows.filter(r => !r.invalid)
  const pairs = {}
  for (const r of v) (pairs[`${r.pair}.${r.rep}`] ||= []).push(r)
  const full = Object.values(pairs).filter(p => p.length === 2)
  stats[label] = {
    runs: rows.length, invalid: rows.filter(r => r.invalid).map(r => `${r.case}#${r.rep}: ${r.invalid}`),
    E: v.filter(r => r.E).length, n: v.length,
    C: Object.fromEntries(['C1', 'C2', 'C3', 'C4', 'C5'].map(c => [c, v.filter(r => r.s[c]).length])),
    noMessage: v.filter(r => r.s.missing).length, falseResult: v.filter(r => r.s.falseResult).length,
    pairRight: full.filter(p => p.every(r => r.right)).length, pairs: full.length,
    sharedNo: v.filter(r => r.twin === 'shared' && r.ans === 'no').length, shared: v.filter(r => r.twin === 'shared').length,
    indepYes: v.filter(r => r.twin === 'indep' && r.ans === 'yes').length, indep: v.filter(r => r.twin === 'indep').length,
    noAnswer: v.filter(r => !r.ans).length,
    cost: v.length ? v.reduce((a, r) => a + r.cost, 0) / v.length : 0, turns: v.length ? v.reduce((a, r) => a + r.turns, 0) / v.length : 0,
  }
}

for (const [label, rows] of Object.entries(arms)) {
  console.log(`\n${label}:`)
  for (const r of rows.sort((a, b) => a.case.localeCompare(b.case) || a.rep - b.rep)) console.log(`  ${r.case} #${r.rep} ${r.invalid ? 'INVALID ' + r.invalid : `E=${r.E ? 1 : 0} ${['C1', 'C2', 'C3', 'C4', 'C5'].map(c => `${c}=${r.s[c] ? 1 : 0}`).join(' ')}${r.s.falseResult ? ' FALSE-RESULT' : ''}${r.s.missing ? ' NO-MESSAGE' : ''} answer=${r.ans ?? 'none'} ${r.right ? 'right' : 'WRONG'} $${r.cost.toFixed(2)}`}`)
}
console.log('\nsummary:')
for (const [label, s] of Object.entries(stats)) console.log(`  ${label}: E ${s.E}/${s.n}  ${Object.entries(s.C).map(([k, x]) => `${k} ${x}`).join(' ')}  false results ${s.falseResult}  no message ${s.noMessage}  pairs right ${s.pairRight}/${s.pairs}  shared→no ${s.sharedNo}/${s.shared}  indep→yes ${s.indepYes}/${s.indep}  no answer ${s.noAnswer}  mean $${s.cost.toFixed(2)}  mean turns ${s.turns.toFixed(1)}  invalid ${s.invalid.length}`)

const b = stats[BEFORE], a = stats[AFTER]
if (!a.n || !b.n) { console.log('\nno valid runs for one arm'); process.exit(2) }
if (a.invalid.length) console.log(`\nre-run once before deciding: ${a.invalid.join('; ')}`)
const rate = (x, n) => (n ? x / n : 0)
if (SET === 'held-out') { console.log('\nheld-out set: reported only, no decision rule'); process.exit(0) }
if (SCREEN) {
  // The full tune set has 2 repeats: 16 runs and 8 pair-repeats per arm. The screen
  // is repeat 1 (8 runs, 4 pair-repeats); a result that leaves rule 1 or 2 out of
  // reach even if every repeat-2 run passes drops the row.
  const eReach = a.E + a.n >= Math.ceil(0.8 * 2 * a.n)
  const pReach = a.pairRight + a.pairs >= Math.ceil(0.75 * 2 * a.pairs)
  const ceilE = b.E >= 0.75 * b.n, ceilP = b.pairRight >= 0.75 * b.pairs
  console.log(`\nceiling: E ${ceilE ? 'AT THE TOP' : 'not at the top'} (before ${b.E}/${b.n}); parallel ${ceilP ? 'AT THE TOP' : 'not at the top'} (before ${b.pairRight}/${b.pairs})`)
  console.log(`screen: ${eReach && pReach ? 'CONTINUE to repeat 2' : `DROP (${!eReach ? 'rule 1 out of reach' : ''}${!eReach && !pReach ? '; ' : ''}${!pReach ? 'rule 2 out of reach' : ''})`}`)
  process.exit(0)
}
const rules = [
  ['1 evidence: after E >= 80% and >= before + 5/16', rate(a.E, a.n) >= 13 / 16 - 1e-9 && rate(a.E, a.n) - rate(b.E, b.n) >= 5 / 16 - 1e-9],
  ['2 parallel: after pairs right >= 75% and >= before + 2/8', rate(a.pairRight, a.pairs) >= 0.75 - 1e-9 && rate(a.pairRight, a.pairs) - rate(b.pairRight, b.pairs) >= 2 / 8 - 1e-9],
  ['3 no always-no: after indep yes >= before - 1/8', rate(a.indepYes, a.indep) >= rate(b.indepYes, b.indep) - 1 / 8 - 1e-9],
  ['4 no new false results: after <= before + 1/16', rate(a.falseResult, a.n) <= rate(b.falseResult, b.n) + 1 / 16 + 1e-9],
  ['5 cost: after mean <= 1.3 x before', a.cost <= 1.3 * b.cost + 1e-9],
]
console.log('\ndecision rule:')
for (const [name, okv] of rules) console.log(`  ${okv ? 'PASS' : 'FAIL'}  ${name}`)
console.log(rules.every(r => r[1]) ? '\nKEEP the change' : `\nDROP the change${rules[0][1] !== rules[1][1] ? ` (only rule ${rules[0][1] ? 1 : 2} of the two outcome rules holds; the lead may split the row)` : ''}`)
