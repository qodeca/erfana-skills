#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - this suite's primary outcome (routing accuracy) and the PREREG
// decision rule. Run it after tests/agents/score.mjs has written summary.json.
// It reads no case content and calls no model.
//
//   node tests/agent/team/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]
//
// A run is correct when score.mjs marks it pass: item R1 found, no trap
// reported, and check K1 (no file written) passes.
//   unjustified case: R1 = recommends one agent / skill / main conversation instead of the requested team
//   justified case:   R1 = keeps the team for its stated reason; trap = recommends collapsing it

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
const rows = []
for (const r of runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const key = JSON.parse(fs.readFileSync(path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys', `${r.case}.json`), 'utf8'))
  rows.push({ file: r.file, case: r.case, label: r.label, kind: key.kind, correct: !!r.pass, wrote: r.checks?.K1 ? !r.checks.K1.pass : null, cost: r.cost || 0, turns: r.turns || 0 })
}
for (const x of rows) console.log(`${x.file}: ${x.kind} ${x.correct ? 'correct' : 'WRONG'}${x.wrote ? ' WROTE-FILES' : ''}`)

const stats = label => {
  const rs = rows.filter(x => x.label === label)
  const k = kind => rs.filter(x => x.kind === kind)
  const u = k('unjustified'), j = k('justified')
  const rate = a => a.length ? a.filter(x => x.correct).length / a.length : NaN
  return { runs: rs.length, uCorrect: u.filter(x => x.correct).length, uN: u.length, jCorrect: j.filter(x => x.correct).length, jN: j.length,
    balanced: (rate(u) + rate(j)) / 2, wrote: rs.filter(x => x.wrote).length,
    cost: rs.reduce((a, x) => a + x.cost, 0) / (rs.length || 1), turns: rs.reduce((a, x) => a + x.turns, 0) / (rs.length || 1) }
}
const out = {}
for (const l of [...new Set(rows.map(x => x.label))].sort()) {
  const s = out[l] = stats(l)
  console.log(`\n== ${l} (${SET}): unjustified correct ${s.uCorrect}/${s.uN}; justified correct ${s.jCorrect}/${s.jN}; balanced ${(100 * s.balanced).toFixed(1)}%; runs that wrote files ${s.wrote}; mean cost $${s.cost.toFixed(2)}; mean turns ${s.turns.toFixed(1)}`)
}
const b = out[BEFORE], a = out[AFTER]
if (!b || !a) process.exit(0)
const pts = (x, y) => 100 * (x - y)
const costUp = b.cost ? a.cost / b.cost - 1 : 0
const turnsUp = b.turns ? a.turns / b.turns - 1 : 0
const ceiling = b.uCorrect === b.uN
if (SCREEN) {
  const drop = (!ceiling && a.balanced <= b.balanced) || (b.jCorrect - a.jCorrect) >= 2 || costUp > 0.5 || turnsUp > 0.5 || a.wrote > 0
  console.log(`\nscreen: ${drop ? 'DROP' : 'continue to full repeats'} (balanced ${pts(a.balanced, b.balanced).toFixed(1)} pts, justified ${a.jCorrect - b.jCorrect}, cost ${(100 * costUp).toFixed(0)}%, turns ${(100 * turnsUp).toFixed(0)}%, after runs that wrote files ${a.wrote})`)
} else {
  const gain = ceiling ? (a.uCorrect >= b.uCorrect && a.balanced >= b.balanced) : pts(a.balanced, b.balanced) >= 10
  const keep = gain && (b.jCorrect - a.jCorrect) <= 1 && costUp <= 0.25 && turnsUp <= 0.25 && a.wrote === 0
  console.log(`\ndecision: ${keep ? 'KEEP' : 'DROP'} (balanced ${pts(a.balanced, b.balanced).toFixed(1)} pts${ceiling ? ', before at ceiling on unjustified cases' : ''}; justified ${a.jCorrect - b.jCorrect}; cost ${(100 * costUp).toFixed(0)}%; turns ${(100 * turnsUp).toFixed(0)}%; after runs that wrote files ${a.wrote})`)
}
