#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// golden.mjs - applies the PREREG decision rules of the golden set for one row
// (S5 or A22) after tests/agents/score.mjs has written <runs>/summary.json. It
// reads no case content and calls no model.
//
//   node tests/issue/golden/golden.mjs --runs <dir> --row S5|A22 [--set tune|held-out] [--before before --after after] [--screen]
//
// Per run: quality = score.mjs "pass" (every key item found, no trap or false
// alarm, every pass check passes); tokens = the `tokens` metric check.
// Row S5 uses the review and implement cases; row A22 the verify and implement cases.
// Intervals: two-level bootstrap (cases, then runs within a case), 4,000 resamples,
// 90% interval (5th to 95th percentile), as a TOST at 5% per side.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const ROW = opt('--row', '')
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const KINDS = { S5: ['review', 'implement'], A22: ['verify', 'implement'] }[ROW]
const sumFile = path.join(RUNS, 'summary.json')
if (!KINDS || !fs.existsSync(sumFile)) { console.error('usage: --runs <dir> --row S5|A22 (run tests/agents/score.mjs first)'); process.exit(2) }

const rows = []
for (const r of JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const key = JSON.parse(fs.readFileSync(path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys', `${r.case}.json`), 'utf8'))
  if (!KINDS.includes(key.kind)) continue
  const tokens = Object.values(r.checks || {}).find(c => c.kind === 'metric' && c.name === 'tokens')?.value ?? null
  rows.push({ file: r.file, case: r.case, kind: key.kind, clean: !!key.clean, label: r.label, pass: r.pass ? 1 : 0, tokens, cost: r.cost || 0,
    found: r.found?.length ?? null, planted: r.planted || 0, falseAlarms: r.falseAlarms ?? null })
}
for (const x of rows) console.log(`${x.file}: ${x.kind}${x.clean ? ' clean' : ''} ${x.pass ? 'PASS' : 'fail'} tokens=${x.tokens} cost=$${x.cost.toFixed(2)}${x.found !== null ? ` found ${x.found}/${x.planted} false-alarms ${x.falseAlarms}` : ''}`)

const missing = rows.filter(x => x.tokens === null).length
if (missing) console.log(`\nWARNING: ${missing} runs have no token count; they are left out of the token means.`)

const mean = v => { const ok = v.filter(x => x !== null); return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null }
const cases = [...new Set(rows.map(x => x.case))].sort()
const runsOf = (l, c) => rows.filter(x => x.label === l && x.case === c)
const passRate = rs => mean(rs.map(x => x.pass))
const tokMean = rs => mean(rs.map(x => x.tokens))

function summary(l) {
  const rs = rows.filter(x => x.label === l)
  const by = k => { const s = rs.filter(x => x.kind === k); return s.length ? `${k} pass ${s.reduce((a, x) => a + x.pass, 0)}/${s.length}, tokens ${Math.round(tokMean(s) ?? 0)}` : null }
  console.log(`\n== ${l} (${ROW}, ${SET}): pass ${rs.reduce((a, x) => a + x.pass, 0)}/${rs.length}; mean tokens ${Math.round(tokMean(rs) ?? 0)}; mean cost $${(mean(rs.map(x => x.cost)) ?? 0).toFixed(2)}; ${KINDS.map(by).filter(Boolean).join('; ')}`)
  return { rs, pass: passRate(rs), tokens: tokMean(rs), cost: mean(rs.map(x => x.cost)) }
}
const b = rows.some(x => x.label === BEFORE) ? summary(BEFORE) : null
const a = rows.some(x => x.label === AFTER) ? summary(AFTER) : null
if (!a || !b) process.exit(0)

const both = cases.filter(c => runsOf(BEFORE, c).length && runsOf(AFTER, c).length)
if (both.length !== cases.length) console.log(`\nWARNING: ${cases.length - both.length} cases have runs in only one arm; they are left out.`)
const pick = (l, cs, draw) => cs.flatMap(c => { const rs = runsOf(l, c); return draw ? rs.map(() => rs[Math.floor(draw() * rs.length)]) : rs })
let seed = 20261214
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const diffs = [], ratios = []
for (let i = 0; i < 4000; i++) {
  const cs = both.map(() => both[Math.floor(rnd() * both.length)])
  const A = pick(AFTER, cs, rnd), B = pick(BEFORE, cs, rnd)
  diffs.push(100 * (passRate(A) - passRate(B)))
  const tb = tokMean(B), ta = tokMean(A)
  if (tb) ratios.push(ta / tb)
}
const q = (v, p) => { const s = [...v].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] }
const d0 = 100 * (passRate(pick(AFTER, both)) - passRate(pick(BEFORE, both)))
const r0 = tokMean(pick(AFTER, both)) / tokMean(pick(BEFORE, both))
const dLo = q(diffs, 0.05), dHi = q(diffs, 0.95), rLo = q(ratios, 0.05), rHi = q(ratios, 0.95)
console.log(`\n== ${ROW} over ${both.length} cases: pass-rate difference ${AFTER} minus ${BEFORE} ${d0.toFixed(1)} points [90% ${dLo.toFixed(1)}, ${dHi.toFixed(1)}]; token ratio ${AFTER}/${BEFORE} ${r0.toFixed(3)} [90% ${rLo.toFixed(3)}, ${rHi.toFixed(3)}]`)

if (SCREEN) {
  const qualityBroken = d0 < -10
  const tokensBroken = ROW === 'S5' ? r0 >= 1 : r0 > 1.10
  console.log(`   futility: pass rate lower by more than 10 points: ${qualityBroken}; ${ROW === 'S5' ? 'no token saving at all (ratio 1 or more)' : 'tokens more than 10% higher'}: ${tokensBroken}`)
  console.log(`   ${qualityBroken || tokensBroken ? 'DROP at the screen' : 'go on to the full repeats'}`)
} else {
  const qualityOk = dLo >= -5
  if (dHi > 5) console.log(`   note: the upper bound is above +5 points (${AFTER} may be better); reported, not a reason to drop.`)
  const tokensOk = ROW === 'S5' ? r0 <= 0.85 && rHi < 1 : rHi <= 1.05
  console.log(`   quality: lower 90% bound of the difference at or above -5 points: ${qualityOk}${qualityOk ? '' : ' - report this row as "quality unchanged: not shown" (the margin may be unreachable at this sample size; see PREREG)'}`)
  console.log(`   tokens: ${ROW === 'S5' ? 'ratio at most 0.85 and upper 90% bound below 1' : 'upper 90% bound of the ratio at most 1.05'}: ${tokensOk}`)
  console.log(`   ${qualityOk && tokensOk ? 'KEEP the change' : 'DROP the change'}`)
}
