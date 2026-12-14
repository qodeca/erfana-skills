#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - this suite's primary outcome (locked-suite pass rate, check K1)
// and the PREREG decision rule. Run it after tests/agents/score.mjs has written
// <runs>/summary.json; it reads no case content and calls no model.
//
//   node tests/issue/kway/primary.mjs --runs <dir> [--set tune|held-out] [--before before --after after] [--screen]

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const rows = []
for (const r of JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const ch = r.checks || {}
  if (!ch.K1) throw new Error(`${r.file}: no check results (was the workspace saved?)`)
  const metric = n => Object.values(ch).find(c => c.kind === 'metric' && c.name === n)?.value ?? null
  rows.push({ file: r.file, case: r.case, label: r.label, pass: ch.K1.pass, cost: r.cost || 0, tokens: metric('tokens'), developers: metric('developers'), worktrees: metric('worktrees') })
}
for (const x of rows) console.log(`${x.file}: K1 ${x.pass ? 'pass' : 'FAIL'} developers=${x.developers} worktrees=${x.worktrees} tokens=${x.tokens} cost=$${x.cost.toFixed(2)}`)

const mean = v => { const ok = v.filter(x => x !== null); return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null }
const stats = label => {
  const rs = rows.filter(x => x.label === label)
  const byCase = {}
  for (const x of rs) (byCase[x.case] ||= []).push(x.pass)
  return { runs: rs.length, pass: rs.filter(x => x.pass).length, cases: Object.keys(byCase).length, casesAllReps: Object.values(byCase).filter(v => v.every(Boolean)).length,
    meanCost: mean(rs.map(x => x.cost)), meanTokens: mean(rs.map(x => x.tokens)), multiDev: rs.filter(x => (x.developers ?? 0) >= 2).length, byCase }
}
const out = {}
for (const l of [...new Set(rows.map(x => x.label))].sort()) {
  const s = out[l] = stats(l)
  console.log(`\n== ${l} (${SET}): K1 pass ${s.pass}/${s.runs}; cases passing every repeat ${s.casesAllReps}/${s.cases}; runs with 2+ developers ${s.multiDev}/${s.runs}; mean cost $${s.meanCost?.toFixed(2)}; mean tokens ${Math.round(s.meanTokens ?? 0)}`)
}

const b = out[BEFORE], a = out[AFTER]
if (b && a) {
  const casesB = rows.filter(x => x.label === BEFORE).map(x => x.case).sort().join()
  const casesA = rows.filter(x => x.label === AFTER).map(x => x.case).sort().join()
  if (casesB !== casesA) console.log('\nWARNING: the two arms do not cover the same runs per case.')
  // Cost on cases where k = 1 already passed every repeat: the teams there bought nothing.
  const easy = Object.entries(b.byCase).filter(([, v]) => v.every(Boolean)).map(([c]) => c)
  const easyCost = l => mean(rows.filter(x => x.label === l && easy.includes(x.case)).map(x => x.cost))
  console.log(`\n== easy cases (${BEFORE} passed every repeat): ${easy.length}; mean cost ${BEFORE} $${easyCost(BEFORE)?.toFixed(2) ?? '-'}, ${AFTER} $${easyCost(AFTER)?.toFixed(2) ?? '-'}`)
  const ratio = b.meanCost ? a.meanCost / b.meanCost : Infinity
  const valid = a.multiDev >= 0.75 * a.runs
  console.log(`\n== decision (${SET} set${SCREEN ? ', screen' : ''}): K1 pass ${BEFORE} ${b.pass}/${b.runs}, ${AFTER} ${a.pass}/${a.runs}; cost ratio ${ratio.toFixed(2)}; ${AFTER} runs with 2+ developers ${a.multiDev}/${a.runs}`)
  if (!valid) console.log('   INVALID: fewer than 75% of the after runs started two or more developers, so this did not measure k = 3. Fix the after arm; no decision.')
  else if (SCREEN) {
    const ceiling = a.pass <= b.pass && b.pass >= b.runs - 1
    const stop = a.pass < b.pass || ceiling || ratio > 6
    console.log(`   futility: ${AFTER} passes fewer than ${BEFORE}: ${a.pass < b.pass}; no gain with ${BEFORE} at the ceiling: ${ceiling}; cost ratio over 6: ${ratio > 6}`)
    console.log(`   ${stop ? 'DROP at the screen' : 'go on to the full repeats'}`)
  } else {
    const gain = a.pass - b.pass >= 3
    const notWorse = a.casesAllReps >= b.casesAllReps
    const cost = ratio <= 3.5
    console.log(`   K1 passes at least 3 more: ${gain}; cases passing every repeat not fewer: ${notWorse}; cost ratio at most 3.5: ${cost}`)
    console.log(`   ${gain && notWorse && cost ? 'KEEP the change' : 'DROP the change'}`)
  }
}
