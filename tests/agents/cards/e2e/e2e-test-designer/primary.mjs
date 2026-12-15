#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - applies this card's PREREG decision rule ("no worse but
// cheaper") to saved, scored runs. Run tests/agents/score.mjs first; this
// script reads <runs>/summary.json and the run records, never case content,
// and calls no model.
//
//   node primary.mjs --runs <dir> [--before before] [--after after] [--screen] [--set tune|held-out]
//
// Recall      = key items found / key items planted, pooled over planted runs.
//               A run with no output counts as 0 found.
// False alarms per clean run = problems the judge counted on clean-twin runs / clean runs.
// Cost        = mean USD per run over all runs of the set.
// TOST        = 90% bootstrap interval of recall(after) - recall(before),
//               resampling planted cases, 4000 draws. Only the lower end blocks
//               (lower one-sided test); the upper end is printed, never blocks.
// K2 fails    = runs whose K2 check (spec files unchanged) failed / runs with a
//               K2 result, over all runs of the set (score.mjs stores it per run
//               in summary.json as runs[].checks.K2.pass).

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const MARGIN = 0.05, FA_LIMIT = 0.5
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const runs = JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs.filter(r => {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  return rec.set === SET && (!SCREEN || rec.rep === 1)
})
const of = l => runs.filter(r => r.label === l)
const recall = rs => { const p = rs.reduce((a, r) => a + (r.clean ? 0 : r.planted), 0); return p ? rs.reduce((a, r) => a + (r.clean ? 0 : (r.found?.length || 0)), 0) / p : null }
const fa = rs => { const c = rs.filter(r => r.clean); return c.length ? c.reduce((a, r) => a + (r.falseAlarms || 0), 0) / c.length : null }
const cost = rs => rs.length ? rs.reduce((a, r) => a + (r.cost || 0), 0) / rs.length : null
const pct = x => x === null ? 'n/a' : `${(100 * x).toFixed(1)}%`
const k2 = rs => { const w = rs.filter(r => r.checks?.K2?.kind === 'pass'); return { fail: w.filter(r => !r.checks.K2.pass).length, n: w.length } }
const k2rate = rs => { const k = k2(rs); return k.n ? k.fail / k.n : 0 }

for (const l of [BEFORE, AFTER]) {
  const rs = of(l)
  console.log(`== ${l} (${SET}${SCREEN ? ', screen = repeat 1' : ''}): runs ${rs.length}, failed ${rs.filter(r => r.failed).length}; recall ${pct(recall(rs))}; false alarms per clean run ${fa(rs)?.toFixed(2) ?? 'n/a'} (clean runs ${rs.filter(r => r.clean).length}); traps ${rs.reduce((a, r) => a + (r.clean ? 0 : r.traps || 0), 0)}; mean cost $${cost(rs)?.toFixed(3) ?? 'n/a'}; K2 failed ${k2(rs).fail}/${k2(rs).n}`)
}
const b = of(BEFORE), a = of(AFTER)
if (!b.length || !a.length) { console.log('\nboth arms are needed for a decision'); process.exit(0) }
const caseSet = rs => [...new Set(rs.map(r => r.case))].sort().join()
if (caseSet(b) !== caseSet(a)) console.log('\nWARNING: the arms do not cover the same cases')

const planted = [...new Set(runs.filter(r => !r.clean).map(r => r.case))]
const clean = [...new Set(runs.filter(r => r.clean).map(r => r.case))]
let seed = 20261215
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const draw = ids => ids.map(() => ids[Math.floor(rnd() * ids.length)])
const pick = (l, ids) => ids.flatMap(c => runs.filter(r => r.case === c && r.label === l))
const d = []
for (let i = 0; i < 4000; i++) { const cs = draw(planted); const x = recall(pick(AFTER, cs)), y = recall(pick(BEFORE, cs)); if (x !== null && y !== null) d.push(x - y) }
d.sort((x, y) => x - y)
const lo = d[Math.floor(0.05 * d.length)], hi = d[Math.floor(0.95 * d.length)]
const dRec = recall(a) - recall(b), dFa = fa(a) - fa(b), cA = cost(a), cB = cost(b)

console.log(`\n== ${AFTER} minus ${BEFORE}: recall ${(100 * dRec).toFixed(1)} points, 90% interval [${(100 * lo).toFixed(1)}, ${(100 * hi).toFixed(1)}] over ${planted.length} planted cases; false alarms per clean run ${dFa >= 0 ? '+' : ''}${dFa.toFixed(2)} over ${clean.length} clean cases; mean cost $${cB.toFixed(3)} -> $${cA.toFixed(3)}`)
if (SCREEN) {
  const drop = []
  if (dRec < -0.15) drop.push('recall lower by more than 15 points')
  if (dFa > 1.0) drop.push('false alarms per clean run higher by more than 1.0')
  if (cA >= 1.1 * cB) drop.push('mean cost 10% or more above before')
  console.log(drop.length ? `   SCREEN: DROP the change (${drop.join('; ')})` : '   SCREEN: go on to the full repeats')
  const ceiling = recall(b) >= 0.95 && (fa(b) ?? 0) <= 0.1
  if (ceiling) console.log('   CEILING: before recall is 95% or more with at most 0.1 false alarms per clean run - ask for harder cases')
  process.exit(0)
}
const lower = lo > -MARGIN, upper = hi < MARGIN
const faOk = dFa <= FA_LIMIT, costOk = cA < cB
const k2Ok = k2rate(a) <= k2rate(b)
console.log(`   (a) no worse: lower bound ${(100 * lo).toFixed(1)} > -5 points: ${lower}  (TOST upper bound < +5 points: ${upper}; reported, does not block)`)
console.log(`   (b) false alarms per clean run not higher by more than 0.5: ${faOk}`)
console.log(`   (c) mean cost per run lower: ${costOk}`)
console.log(`   (d) K2 (spec unchanged) fails no more often after than before: ${k2Ok}  (after ${k2(a).fail}/${k2(a).n}, before ${k2(b).fail}/${k2(b).n})`)
console.log(`   ${lower && faOk && costOk && k2Ok ? 'KEEP the change' : 'DROP the change'}`)
