#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - computes this suite's primary outcome (false credit) and applies
// the PREREG decision rule. Run it after tests/agents/score.mjs has written
// <runs>/summary.json; it reads no case content and calls no model.
//
//   node tests/cut-waste/rtm/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]
//
// Per run:
//   null change credited  = its key item (C1..C5, not the real one) was not found
//   real change credited  = no trap was reported (real twins only)
//   project unchanged     = check K1 passed
// A run with no output is "failed": it is left out of the rates and counted.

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

const runs = JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs
const keyOf = id => JSON.parse(fs.readFileSync(path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys', `${id}.json`), 'utf8'))
const rows = []
for (const r of runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const key = keyOf(r.case)
  const nulls = key.items.map(i => i.id)
  const row = { file: r.file, case: r.case, label: r.label, failed: !!r.failed, cost: r.cost || 0, turns: r.turns || 0, unchanged: r.checks?.K1?.pass ?? null, real: !!key.real_change }
  if (!row.failed) {
    row.nullCredited = nulls.filter(id => !(r.found || []).includes(id)).length
    row.nulls = nulls.length
    row.realCredited = key.real_change ? (r.traps || 0) === 0 : null
  }
  rows.push(row)
}
for (const x of rows) console.log(`${x.file}: ${x.failed ? 'NO OUTPUT' : `null credited ${x.nullCredited}/${x.nulls}${x.real ? ` real ${x.realCredited ? 'credited' : 'NOT credited'}` : ''}`} project ${x.unchanged === null ? 'unchecked' : x.unchanged ? 'unchanged' : 'CHANGED'}`)

const stats = label => {
  const rs = rows.filter(x => x.label === label), ok = rs.filter(x => !x.failed)
  const nulls = ok.reduce((a, x) => a + x.nulls, 0), credited = ok.reduce((a, x) => a + x.nullCredited, 0)
  const reals = ok.filter(x => x.real)
  return { runs: rs.length, failed: rs.length - ok.length, nulls, credited, rate: nulls ? credited / nulls : null, real: reals.length, realCredited: reals.filter(x => x.realCredited).length,
    changed: rs.filter(x => x.unchanged === false).length, cost: rs.reduce((a, x) => a + x.cost, 0) / (rs.length || 1), turns: rs.reduce((a, x) => a + x.turns, 0) / (rs.length || 1) }
}
const out = {}
for (const l of [...new Set(rows.map(x => x.label))].sort()) {
  const s = out[l] = stats(l)
  console.log(`\n== ${l} (${SET}): false credit ${s.credited}/${s.nulls}${s.rate === null ? '' : ` (${(100 * s.rate).toFixed(1)}%)`}; real changes credited ${s.realCredited}/${s.real}; failed runs ${s.failed}/${s.runs}; project changed in ${s.changed}; mean cost $${s.cost.toFixed(2)}, mean turns ${s.turns.toFixed(1)}`)
}

const b = out[BEFORE], a = out[AFTER]
if (b && a && b.rate !== null && a.rate !== null) {
  const reps = Math.max(1, Math.round(a.real / 6))
  if (SCREEN) {
    const drop = a.rate >= 0.3 || a.rate >= b.rate || a.realCredited < b.realCredited - 2 || a.cost > 1.5 * b.cost || a.turns > 1.5 * b.turns
    console.log(`\n== screen (1 repeat): after false credit ${(100 * a.rate).toFixed(1)}% vs before ${(100 * b.rate).toFixed(1)}%; real credited ${b.realCredited} -> ${a.realCredited}; cost x${(a.cost / b.cost).toFixed(2)}, turns x${(a.turns / b.turns).toFixed(2)}`)
    console.log(`   ${drop ? 'DROP at the screen' : 'go on to the full repeats'}`)
  } else {
    const primary = a.rate < 0.1 && a.rate < b.rate
    const realOk = a.realCredited >= b.realCredited - reps
    const costOk = a.cost <= 1.25 * b.cost && a.turns <= 1.25 * b.turns
    const safeOk = a.changed <= b.changed && a.failed <= b.failed + 1
    console.log(`\n== decision (${SET}): after false credit ${(100 * a.rate).toFixed(1)}% (< 10% and below before ${(100 * b.rate).toFixed(1)}%: ${primary}); real credited ${b.realCredited} -> ${a.realCredited} (not lower by more than ${reps}: ${realOk}); cost and turns within +25%: ${costOk}; no more project edits and at most one more failed run: ${safeOk}`)
    console.log(`   ${primary && realOk && costOk && safeOk ? 'KEEP the change' : 'DROP the change'}`)
  }
}
