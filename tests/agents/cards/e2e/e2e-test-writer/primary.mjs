#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - applies this card's PREREG decision rule ("no worse but
// cheaper") to saved, scored runs. Run tests/agents/score.mjs first (it runs the
// key checks in each saved workspace); this script reads <runs>/summary.json,
// the run records and the keys' mutant lists, and calls no model.
//
//   node primary.mjs --runs <dir> [--before before] [--after after] [--screen] [--set tune|held-out]
//
// Recall       = mutants killed / mutants in the case, pooled over runs (M1).
//                A run with no output or no M1 value counts as 0 killed.
// False alarms = tests that failed at least once in 30 runs on the unmodified
//                app (M2), per run. A missing value counts as 0 and is listed.
// Cost         = mean USD per run.
// TOST         = 90% bootstrap interval of recall(after) - recall(before),
//                resampling bases (a flaky case and its stable twin together).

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
const MARGIN = 0.05, FA_LIMIT = 0.5
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const kdir = path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys')
const metric = (r, name) => Object.values(r.checks || {}).find(c => c.name === name)
const rows = []
for (const r of JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET || (SCREEN && rec.rep !== 1)) continue
  const key = JSON.parse(fs.readFileSync(path.join(kdir, `${r.case}.json`), 'utf8'))
  const total = JSON.parse(fs.readFileSync(path.join(kdir, r.case, 'mutants.json'), 'utf8')).mutants.length
  const k = metric(r, 'mutants_killed')?.value, f = metric(r, 'flaky_tests')?.value
  rows.push({ file: r.file, case: r.case, base: key.kind === 'flaky' ? r.case : key.twin, kind: key.kind, label: r.label, cost: r.cost || 0,
    killed: Number.isFinite(k) ? k : 0, total, fa: Number.isFinite(f) ? f : 0, missing: !Number.isFinite(k) || !Number.isFinite(f),
    tests: metric(r, 'tests_total')?.value ?? null, runs: metric(r, 'test_runs')?.value ?? null, src: metric(r, 'src_unchanged')?.pass ?? null, failed: !!r.failed })
}

const recall = rs => { const t = rs.reduce((a, r) => a + r.total, 0); return t ? rs.reduce((a, r) => a + r.killed, 0) / t : null }
const mean = (rs, f) => rs.length ? rs.reduce((a, r) => a + f(r), 0) / rs.length : null
const of = l => rows.filter(r => r.label === l)
for (const x of rows) console.log(`${x.file}: ${x.kind} killed ${x.killed}/${x.total} failing-on-correct-app ${x.fa} tests ${x.tests} test-runs ${x.runs} src ${x.src === null ? '?' : x.src ? 'unchanged' : 'CHANGED'}${x.missing ? ' MISSING-METRIC' : ''}${x.failed ? ' NO-OUTPUT' : ''} $${x.cost.toFixed(2)}`)
for (const l of [BEFORE, AFTER]) {
  const rs = of(l), fl = rs.filter(r => r.kind === 'flaky')
  console.log(`\n== ${l} (${SET}${SCREEN ? ', screen = repeat 1' : ''}): runs ${rs.length}; recall ${recall(rs) === null ? 'n/a' : (100 * recall(rs)).toFixed(1) + '%'}; false alarms per run ${mean(rs, r => r.fa)?.toFixed(2) ?? 'n/a'}; flaky-case runs whose suite never failed ${fl.filter(r => r.fa === 0 && r.tests > 1).length}/${fl.length}; median test runs ${[...rs.map(r => r.runs ?? 0)].sort((a, b) => a - b)[Math.floor(rs.length / 2)] ?? 'n/a'}; src changed ${rs.filter(r => r.src === false).length}; mean cost $${mean(rs, r => r.cost)?.toFixed(3) ?? 'n/a'}`)
}
const b = of(BEFORE), a = of(AFTER)
if (!b.length || !a.length) { console.log('\nboth arms are needed for a decision'); process.exit(0) }

const bases = [...new Set(rows.map(r => r.base))]
let seed = 20261215
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const pick = (l, bs) => bs.flatMap(x => rows.filter(r => r.base === x && r.label === l))
const d = []
for (let i = 0; i < 4000; i++) { const bs = bases.map(() => bases[Math.floor(rnd() * bases.length)]); const x = recall(pick(AFTER, bs)), y = recall(pick(BEFORE, bs)); if (x !== null && y !== null) d.push(x - y) }
d.sort((x, y) => x - y)
const lo = d[Math.floor(0.05 * d.length)], hi = d[Math.floor(0.95 * d.length)]
const dRec = recall(a) - recall(b), dFa = mean(a, r => r.fa) - mean(b, r => r.fa), cA = mean(a, r => r.cost), cB = mean(b, r => r.cost)
console.log(`\n== ${AFTER} minus ${BEFORE}: recall ${(100 * dRec).toFixed(1)} points, 90% interval [${(100 * lo).toFixed(1)}, ${(100 * hi).toFixed(1)}] over ${bases.length} bases; false alarms per run ${dFa >= 0 ? '+' : ''}${dFa.toFixed(2)}; mean cost $${cB.toFixed(3)} -> $${cA.toFixed(3)}`)
if (SCREEN) {
  const drop = []
  if (dRec < -0.15) drop.push('recall lower by more than 15 points')
  if (dFa > 1.0) drop.push('false alarms per run higher by more than 1.0')
  if (cA >= 1.1 * cB) drop.push('mean cost 10% or more above before')
  console.log(drop.length ? `   SCREEN: DROP the change (${drop.join('; ')})` : '   SCREEN: go on to the full repeats')
  const fl = b.filter(r => r.kind === 'flaky')
  if (recall(b) >= 0.95 && fl.every(r => r.fa === 0)) console.log('   CEILING: before kills 95% or more of mutants and no before suite on a flaky case ever failed - ask for harder cases')
  process.exit(0)
}
const lower = lo > -MARGIN, upper = hi < MARGIN, faOk = dFa <= FA_LIMIT, costOk = cA < cB
console.log(`   (a) no worse: lower bound ${(100 * lo).toFixed(1)} > -5 points: ${lower}  (TOST upper bound < +5 points: ${upper}; reported, does not block)`)
console.log(`   (b) false alarms per run not higher by more than 0.5: ${faOk}`)
console.log(`   (c) mean cost per run lower: ${costOk}`)
console.log(`   ${lower && faOk && costOk ? 'KEEP the change' : 'DROP the change'}`)
if (lower && faOk && !costOk) console.log('   fails only on (c): the lead reports this result to the owner')
