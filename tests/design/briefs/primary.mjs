#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Applies the A29 decision rule (PREREG.md). Run tests/agents/score.mjs (key
// checks) and pairwise.mjs first; this script reads the run records, runs the
// key checks again through score.mjs's saved workspaces, and reads the pairwise
// cache. No model calls.
//
//   node tests/design/briefs/primary.mjs --runs <dir> [--before before] [--after after] [--set tune|held-out] [--screen]

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const RUNS = path.resolve(opt('--runs') || '')
const [B, A] = [opt('--before') || 'before', opt('--after') || 'after']
const set = opt('--set') || 'tune'
const screen = argv.includes('--screen')
const REF = path.join(HERE, 'checks/referee.mjs')

function runsOf(label) {
  const out = []
  for (const f of readdirSync(RUNS).filter(f => new RegExp(`\\.${label}\\.\\d+\\.json$`).test(f))) {
    const rec = JSON.parse(readFileSync(path.join(RUNS, f), 'utf8'))
    if (rec.set !== set) continue
    const ws = path.join(RUNS, f.replace(/\.json$/, '.workspace'))
    const ref = mode => spawnSync(process.execPath, [REF, mode], { cwd: ws, encoding: 'utf8' })
    const ok = existsSync(ws) && ref('pass').status === 0
    const pairs = existsSync(ws) ? Number(ref('contrast').stdout.trim().split('\n').at(-1)) : NaN
    out.push({ case: rec.case, pass: ok ? 1 : 0, pairs: Number.isFinite(pairs) ? pairs : null, cost: rec.cost || 0, turns: rec.turns || 0 })
  }
  return out
}

const mean = xs => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)
const b = runsOf(B)
const a = runsOf(A)
const ids = [...new Set([...b, ...a].map(r => r.case))].sort()
const by = (rs, f) => Object.fromEntries(ids.map(i => [i, rs.filter(r => r.case === i).map(f).filter(v => v !== null)]))

/** Bootstrap over briefs of mean(after) - mean(before); returns [point, lo90, hi90]. */
function diff(f) {
  const bb = by(b, f), aa = by(a, f)
  const point = mean(a.map(f).filter(v => v !== null)) - mean(b.map(f).filter(v => v !== null))
  const boots = []
  for (let r = 0; r < 4000; r++) {
    const pick = ids.map(() => ids[Math.floor(Math.random() * ids.length)])
    const res = v => v.length ? v.map(() => v[Math.floor(Math.random() * v.length)]) : []
    boots.push(mean(pick.flatMap(i => res(aa[i]))) - mean(pick.flatMap(i => res(bb[i]))))
  }
  boots.sort((x, y) => x - y)
  return [point, boots[Math.floor(0.05 * boots.length)], boots[Math.floor(0.95 * boots.length) - 1]]
}

const pass = diff(r => r.pass)
const pairs = diff(r => r.pairs)
const costB = mean(b.map(r => r.cost)), costA = mean(a.map(r => r.cost))
console.log(`${B}: ${b.length} runs, referee pass ${b.filter(r => r.pass).length}, failing colour pairs mean ${mean(b.map(r => r.pairs ?? 0)).toFixed(2)}, cost $${costB.toFixed(2)}`)
console.log(`${A}: ${a.length} runs, referee pass ${a.filter(r => r.pass).length}, failing colour pairs mean ${mean(a.map(r => r.pairs ?? 0)).toFixed(2)}, cost $${costA.toFixed(2)}`)
console.log(`pass rate difference ${(100 * pass[0]).toFixed(1)} points, 90% ${(100 * pass[1]).toFixed(1)} to ${(100 * pass[2]).toFixed(1)}`)
console.log(`failing pairs difference ${pairs[0].toFixed(2)}, 90% ${pairs[1].toFixed(2)} to ${pairs[2].toFixed(2)}`)

const pwFile = path.join(RUNS, `pairwise.${B}-${A}.json`)
let pw = null
if (existsSync(pwFile)) {
  const v = Object.values(JSON.parse(readFileSync(pwFile, 'utf8'))).filter(x => ids.includes(x.case))
  const byc = {}
  for (const x of v) (byc[x.case] ||= []).push(x.afterScore)
  const cs = Object.keys(byc)
  const boots = []
  for (let r = 0; r < 4000; r++) boots.push(mean(cs.map(() => cs[Math.floor(Math.random() * cs.length)]).flatMap(i => byc[i].map(() => byc[i][Math.floor(Math.random() * byc[i].length)]))))
  boots.sort((x, y) => x - y)
  pw = [mean(v.map(x => x.afterScore)), boots[Math.floor(0.05 * boots.length)], boots[Math.floor(0.95 * boots.length) - 1]]
  console.log(`after win share ${(100 * pw[0]).toFixed(1)}%, 90% ${(100 * pw[1]).toFixed(1)} to ${(100 * pw[2]).toFixed(1)}`)
} else console.log('pairwise: not run')

if (screen) {
  const drop = []
  if (pass[0] <= -0.10) drop.push('after referee pass rate is 10 points or more below before')
  if (pw && pw[0] <= 0.35) drop.push('after wins 35% or less of the blind comparisons')
  if (costB > 0 && costA > 1.1 * costB) drop.push('after mean cost per run is more than 10% above before – the change exists to cut cost')
  if (pairs[0] >= 1) drop.push('after draws at least one more failing colour pair per run')
  console.log(drop.length ? `SCREEN: DROP – ${drop.join('; ')}` : 'SCREEN: go on to the full repeats')
} else {
  const rule = {
    // TOST at +/-5 points; an interval wholly above the upper margin means better, which also keeps.
    passTOST: pass[1] >= -0.05,
    preferenceTOST: pw ? pw[1] >= 0.45 : false,
    colourPairs: pairs[2] <= 0.5,
    cost: costA < costB
  }
  console.log(Object.entries(rule).map(([k, v]) => `${k} ${v ? 'ok' : 'FAIL'}`).join('; '))
  console.log(Object.values(rule).every(Boolean) ? 'DECISION: keep' : 'DECISION: drop')
}
