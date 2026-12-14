#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Applies the contrast suite's decision rule (PREREG.md) to scored runs.
// Run tests/agents/score.mjs first: this script reads its saved .judge files.
//
//   node tests/design/contrast/primary.mjs --runs <dir> --before before --after after \
//        --probe-after <probe.json> [--set tune|held-out] [--screen]

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const RUNS = path.resolve(opt('--runs') || '')
const set = opt('--set') || 'tune'
const screen = argv.includes('--screen')
const [B, A] = [opt('--before') || 'before', opt('--after') || 'after']

function stats(label) {
  const s = { planted: 0, d: 0, l: 0, cleanRuns: 0, fa: 0, traps: 0, cost: 0, runs: 0, turns: 0 }
  for (const f of readdirSync(RUNS).filter(f => new RegExp(`\\.${label}\\.\\d+\\.json$`).test(f))) {
    const rec = JSON.parse(readFileSync(path.join(RUNS, f), 'utf8'))
    if (rec.set !== set) continue
    const key = JSON.parse(readFileSync(path.join(HERE, set === 'tune' ? 'keys' : 'held-out/keys', `${rec.case}.json`), 'utf8'))
    const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
    const j = rec.text && existsSync(jf) ? JSON.parse(readFileSync(jf, 'utf8')) : { items: [], reported: [] }
    s.runs++; s.cost += rec.cost || 0; s.turns += rec.turns || 0
    const found = id => j.items.some(i => i.id === id && i.found)
    if (key.clean) { s.cleanRuns++; s.fa += j.reported.length } else {
      s.planted++
      if (found('D1')) s.d++
      if (found('D1') && found('L1')) s.l++
      s.traps += j.reported.filter(x => x.match === 'TRAP').length
    }
  }
  return { ...s, dRecall: s.d / (s.planted || 1), located: s.l / (s.planted || 1), faPerClean: s.fa / (s.cleanRuns || 1), trapsPerPlanted: s.traps / (s.planted || 1), costPerRun: s.cost / (s.runs || 1) }
}

const b = stats(B)
const a = stats(A)
const show = (n, s) => console.log(`${n}: runs ${s.runs}; found ${s.d}/${s.planted}; located ${s.l}/${s.planted} (${(100 * s.located).toFixed(1)}%); false alarms per clean run ${s.faPerClean.toFixed(2)} (${s.cleanRuns} clean runs); traps per planted run ${s.trapsPerPlanted.toFixed(2)}; cost per run $${s.costPerRun.toFixed(2)}`)
show(B, b)
show(A, a)

const probeFile = opt('--probe-after')
const probe = probeFile && existsSync(probeFile) ? JSON.parse(readFileSync(probeFile, 'utf8')) : null
const probeRows = probe ? probe.rows.filter(r => set === 'all' || r.set === set || !screen) : []
const probeOk = probe ? probeRows.every(r => r.ok) : null
console.log(`probe (after checker): ${probe ? `${probeRows.filter(r => r.ok).length}/${probeRows.length} rows pass` : 'not given'}`)

if (screen) {
  // 1 repeat on the 7 planted tune cases: with 2 repeats the rule needs 13 of 14 located.
  const drop = []
  if (probe && !probeOk) drop.push('the after checker misses a planted tune case or flags a clean twin (deterministic: repeats cannot change it)')
  if (a.l <= 5) drop.push(`after located ${a.l}/7 at the screen: even 7/7 on the second repeat gives at most ${a.l + 7}/14 < 13/14`)
  if (a.faPerClean - b.faPerClean > 1.0) drop.push('after false alarms per clean run exceed before by more than 1.0 (twice the margin)')
  if (b.costPerRun > 0 && a.costPerRun > 1.5 * b.costPerRun) drop.push('after cost per run is more than 50% above before (twice the margin)')
  console.log(drop.length ? `SCREEN: DROP – ${drop.join('; ')}` : 'SCREEN: go on to the full repeats')
} else {
  const rule = {
    probe: probeOk === true,
    located: a.located >= 0.9 && a.located > b.located,
    falseAlarms: a.faPerClean <= b.faPerClean + 0.5,
    cost: b.costPerRun === 0 || a.costPerRun <= 1.25 * b.costPerRun
  }
  console.log(Object.entries(rule).map(([k, v]) => `${k} ${v ? 'ok' : 'FAIL'}`).join('; '))
  console.log(Object.values(rule).every(Boolean) ? 'DECISION: keep' : 'DECISION: drop')
}
