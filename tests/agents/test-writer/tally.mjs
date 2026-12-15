#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - primary outcome and decision for the test-writer suite (PREREG.md).
//
//   node tests/agents/test-writer/tally.mjs --suite <dir> --runs <dir> [--set tune|held-out] [--arms before,after]
//
// Run score.mjs on the runs folder first: this script reads the summary.json
// it writes (one entry per run with its K1 and M1 check results) and the run
// records from run.mjs (<case>.<label>.<rep>.json, for the set). Unlike
// score.mjs, a run with no output, or with no M1 value (no workspace, a check
// that timed out or crashed), counts as mutation score 0 and is listed. A run
// with no output or no K1 result counts as a K1 failure. The 95% interval is a
// bootstrap over cases (2,000 resamples, the same generator as score.mjs).

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const SUITE = path.resolve(opt('--suite', ''))
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const [A, B] = opt('--arms', 'before,after').split(',')
if (!['tune', 'held-out'].includes(SET)) throw new Error('--set must be tune or held-out')
if (!fs.existsSync(path.join(SUITE, 'suite.json'))) throw new Error('usage: --suite <dir> --runs <dir> [--set tune|held-out] [--arms before,after]')
const summaryFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(summaryFile)) throw new Error(`no ${summaryFile}: run tests/agents/score.mjs on this runs folder first`)

const caseIds = new Set(fs.readdirSync(path.join(SUITE, SET === 'tune' ? 'cases' : 'held-out/cases')))
const runs = []
for (const r of JSON.parse(fs.readFileSync(summaryFile, 'utf8')).runs || []) {
  const recFile = path.join(RUNS, r.file)
  const rec = fs.existsSync(recFile) ? JSON.parse(fs.readFileSync(recFile, 'utf8')) : {}
  if ((rec.set || 'tune') !== SET || !caseIds.has(r.case) || ![A, B].includes(r.label)) continue
  const m1 = r.checks?.M1?.value
  const missing = r.failed ? 'no output' : (typeof m1 === 'number' && Number.isFinite(m1) ? null : 'no M1 value')
  runs.push({ file: r.file, case: r.case, label: r.label, score: missing ? 0 : m1, k1: !r.failed && r.checks?.K1?.pass === true ? 1 : 0, missing })
}

const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null
const pick = (label, cases) => cases.flatMap(c => runs.filter(r => r.case === c && r.label === label))
const cases = [...new Set(runs.map(r => r.case))].sort()

console.log(`set ${SET}; arms ${A} vs ${B}; ${cases.length} cases with runs (suite has ${caseIds.size})`)
for (const l of [A, B]) {
  const rs = runs.filter(r => r.label === l)
  const perCase = cases.map(c => `${c} ${mean(rs.filter(r => r.case === c).map(r => r.score))?.toFixed(3) ?? '-'} (n=${rs.filter(r => r.case === c).length})`)
  console.log(`\n== ${l}: ${rs.length} runs; mean mutation score ${mean(rs.map(r => r.score))?.toFixed(3) ?? '-'}; K1 pass ${rs.reduce((a, r) => a + r.k1, 0)}/${rs.length}`)
  console.log(`   per case: ${perCase.join('; ')}`)
  for (const r of rs.filter(x => x.missing)) console.log(`   counted as 0: ${r.file} (${r.missing})`)
}

const sA = mean(pick(A, cases).map(r => r.score)), sB = mean(pick(B, cases).map(r => r.score))
const kA = mean(pick(A, cases).map(r => r.k1)), kB = mean(pick(B, cases).map(r => r.k1))
if (sA === null || sB === null) { console.log('\nno runs for one of the arms; no decision'); process.exit(1) }

let seed = 12345
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const d = []
for (let i = 0; i < 2000; i++) {
  const cs = cases.map(() => cases[Math.floor(rnd() * cases.length)])
  const a = mean(pick(A, cs).map(r => r.score)), b = mean(pick(B, cs).map(r => r.score))
  if (a !== null && b !== null) d.push(b - a)
}
d.sort((x, y) => x - y)
const lo = d[Math.floor(0.025 * d.length)], hi = d[Math.floor(0.975 * d.length)]
const diff = sB - sA
console.log(`\nmutation score: ${A} ${sA.toFixed(3)}, ${B} ${sB.toFixed(3)}, diff ${diff.toFixed(3)} [95% ${lo.toFixed(3)}, ${hi.toFixed(3)}]`)
console.log(`K1 pass rate: ${A} ${kA.toFixed(3)}, ${B} ${kB.toFixed(3)}`)

const reps = Object.fromEntries([A, B].map(l => [l, cases.map(c => runs.filter(r => r.case === c && r.label === l).length)]))
const short = [A, B].filter(l => reps[l].some(n => n < 2) || cases.length < caseIds.size)
if (short.length) console.log(`note: fewer than 2 runs per case, or cases without runs, for ${short.join(', ')} (PREREG plans 2 per case per arm)`)

if (SET !== 'tune') { console.log('\nheld-out: reported only, not part of the decision'); process.exit(0) }
const keep = diff >= 0.10 && lo > 0 && kB >= kA
console.log(`\nDECISION: ${keep ? 'KEEP' : 'DROP'} the change`)
console.log(`  diff >= 0.10: ${diff >= 0.10 ? 'yes' : 'no'}; 95% interval above 0: ${lo > 0 ? 'yes' : 'no'}; K1 after not lower: ${kB >= kA ? 'yes' : 'no'}`)
