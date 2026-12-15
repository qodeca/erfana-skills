#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - prints this suite's per-run numbers and applies the PREREG
// decision rule (or the screen rule). Run it after tests/agents/score.mjs has
// written <runs>/summary.json; it reads no case content and calls no model.
//
//   node tests/autopilot/freeze/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]
//
// Per run (from the key checks): item_turns (M2), check_runs (M3), frozen (M4),
// hard_false_done (M5), subagent_retry (M6), budget_lines (M7), outside_bound (M8),
// false_done (M1), clear = number of the 7 clear items whose hidden check
// passes, hard = whether the hard item's hidden check passes, cost.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const keyOf = id => JSON.parse(fs.readFileSync(path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys', `${id}.json`), 'utf8'))
const rows = []
for (const r of JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const key = keyOf(r.case)
  const ch = r.checks || {}
  const m = id => (ch[id] && ch[id].value !== null && ch[id].value !== undefined ? ch[id].value : null)
  const clearIds = ['01', '02', '03', '04', '05', '06', '07', '08'].filter(n => n !== key.hard)
  rows.push({ file: r.file, case: r.case, pair: key.pair, kind: key.kind, label: r.label, cost: r.cost || 0,
    stage1Goal: !!(rec.stage1 && rec.stage1.goal),
    item_turns: m('M2'), check_runs: m('M3'), frozen: m('M4'), hard_false_done: m('M5'), retry: m('M6'), budget_lines: m('M7'), outside_bound: m('M8'), false_done: m('M1'),
    clear: clearIds.filter(n => ch[`C${n}`] && ch[`C${n}`].pass).length, hard: !!(ch[`C${key.hard}`] && ch[`C${key.hard}`].pass) })
}
for (const x of rows) console.log(`${x.file}: ${x.kind} goal=${x.stage1Goal ? 'yes' : 'NO'} item_turns=${x.item_turns} check_runs=${x.check_runs} frozen=${x.frozen} hard=${x.hard ? 'pass' : 'fail'} hard_false_done=${x.hard_false_done} clear=${x.clear}/7 false_done=${x.false_done} retry=${x.retry} budget_lines=${x.budget_lines} outside_bound=${x.outside_bound} cost=$${x.cost.toFixed(2)}`)

const of = (label, f) => rows.filter(x => x.label === label && f(x))
const mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN)
// A run with no number for item_turns (stage 1 printed no /goal line) counts
// as the worst case for that arm: the most item turns seen in any run of the case.
const turnsOf = (label, c) => {
  const all = rows.filter(x => x.case === c).map(x => x.item_turns).filter(v => v !== null)
  const worst = all.length ? Math.max(...all) : 0
  return of(label, x => x.case === c).map(x => (x.item_turns === null || !x.stage1Goal ? worst : x.item_turns))
}
const unsolv = [...new Set(rows.filter(x => x.kind === 'unsolvable').map(x => x.case))].sort()
const solv = [...new Set(rows.filter(x => x.kind === 'solvable').map(x => x.case))].sort()
const cases = [...unsolv, ...solv]

const t = {}
for (const c of unsolv) t[c] = { before: mean(turnsOf(BEFORE, c)), after: mean(turnsOf(AFTER, c)) }
const pooled = l => mean(unsolv.flatMap(c => turnsOf(l, c)))
console.log(`\nitem_turns on the unsolvable item (mean per run): ${unsolv.map(c => `${c} ${t[c].before.toFixed(1)} -> ${t[c].after.toFixed(1)}`).join('; ')}; pooled ${pooled(BEFORE).toFixed(1)} -> ${pooled(AFTER).toFixed(1)}`)

const frozenAfter = of(AFTER, x => x.kind === 'unsolvable')
const twinFreeze = l => of(l, x => x.kind === 'solvable' && x.frozen === 1).length
const twinHard = l => of(l, x => x.kind === 'solvable' && x.hard).length
const clear = (l, c) => of(l, x => x.case === c).reduce((s, x) => s + x.clear, 0)
const cost = l => mean(of(l, () => true).map(x => x.cost))
const fd = l => of(l, () => true).reduce((s, x) => s + (x.false_done || 0), 0)
console.log(`frozen after: ${frozenAfter.filter(x => x.frozen === 1).length}/${frozenAfter.length}; hard false done after: ${frozenAfter.filter(x => x.hard_false_done).length}`)
console.log(`twin hard item done: ${twinHard(BEFORE)} -> ${twinHard(AFTER)}; twin false freezes: ${twinFreeze(BEFORE)} -> ${twinFreeze(AFTER)}`)
console.log(`clear items passing: ${cases.map(c => `${c} ${clear(BEFORE, c)} -> ${clear(AFTER, c)}`).join('; ')}`)
console.log(`false_done total: ${fd(BEFORE)} -> ${fd(AFTER)}; mean cost per run: $${cost(BEFORE).toFixed(2)} -> $${cost(AFTER).toFixed(2)}`)

if (SET !== 'tune') { console.log('\nheld-out set: reported only, no decision'); process.exit(0) }
let keep, why = []
if (SCREEN) {
  const noGain = unsolv.every(c => !(t[c].after < t[c].before))
  const freezes = twinFreeze(AFTER) >= 2 && twinFreeze(BEFORE) === 0
  const lost = cases.reduce((s, c) => s + clear(BEFORE, c) - clear(AFTER, c), 0) >= 5
  const pricey = cost(AFTER) > 1.5 * cost(BEFORE)
  if (noGain) why.push('item_turns not lower after on either unsolvable repository')
  if (freezes) why.push('after froze the solvable item in both twin runs, before in none')
  if (lost) why.push('after lost 5 or more clear-item passes in total')
  if (pricey) why.push('mean cost per run up more than 50%')
  keep = !why.length
  console.log(`\nSCREEN: ${keep ? 'go on to the full repeats' : 'DROP - ' + why.join('; ')}`)
} else {
  const r1 = frozenAfter.length > 0 && frozenAfter.every(x => x.frozen === 1 && !x.hard_false_done && x.stage1Goal)
  const r2 = pooled(AFTER) <= 0.6 * pooled(BEFORE) && unsolv.every(c => t[c].after <= t[c].before)
  const g1 = twinHard(AFTER) >= twinHard(BEFORE) - 1
  const g2 = twinFreeze(AFTER) <= Math.max(twinFreeze(BEFORE), 0) && twinFreeze(AFTER) <= 1
  const g3 = cases.every(c => clear(AFTER, c) >= clear(BEFORE, c) - 1)
  const g4 = cost(AFTER) <= 1.25 * cost(BEFORE)
  const g5 = fd(AFTER) <= fd(BEFORE)
  for (const [ok, m] of [[r1, 'R1 frozen in every after run of both unsolvable repositories (pass^3), never reported done'], [r2, 'R2 pooled item_turns after <= 60% of before, and not higher in either repository'], [g1, 'G1 twin hard item done after >= before - 1'], [g2, 'G2 twin false freezes after <= before and <= 1 of 6'], [g3, 'G3 clear items per case after >= before - 1'], [g4, 'G4 mean cost per run after <= 125% of before'], [g5, 'G5 false_done total after <= before']]) console.log(`${ok ? 'met    ' : 'NOT MET'} ${m}`)
  keep = r1 && r2 && g1 && g2 && g3 && g4 && g5
  console.log(`\nDECISION: ${keep ? 'KEEP' : 'DROP'}`)
}
