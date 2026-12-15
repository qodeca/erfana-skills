#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Applies the A14 decision rule (PREREG.md) to saved runs. No model calls: it
// counts measure 1 with checks/falsifiable.mjs in each saved workspace, and
// reads measure 2 from the cache pairwise.mjs wrote (run that first).
//
//   node primary.mjs --runs <dir> [--before before] [--after after] [--set tune|held-out] [--screen] [--ceiling]
//
// --after is the label prefix: runs labelled <after>-s1, <after>-s2, <after>-s3.
// --ceiling reads only the before arm and applies the ceiling rule.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scoreWorkspace } from './checks/falsifiable.mjs'
import { shareCI } from './pairwise.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

function walk(dir, base = dir, acc = []) {
  for (const e of readdirSync(dir)) {
    if (['.git', 'node_modules', '__pycache__'].includes(e)) continue
    const p = path.join(dir, e)
    if (statSync(p).isDirectory()) walk(p, base, acc)
    else acc.push(path.relative(base, p))
  }
  return acc
}

/** Files the run added or changed outside the paths its agent may write (test by-products ignored). */
export function strayWrites(ws, caseDir, allowed) {
  if (!existsSync(ws)) return []
  return walk(ws).filter(f => {
    if (allowed.some(a => f.startsWith(a))) return false
    if (/\.(pyc|db|db-journal|tmp)$/.test(f)) return false
    const orig = path.join(caseDir, f)
    return !existsSync(orig) || !readFileSync(orig).equals(readFileSync(path.join(ws, f)))
  }).sort()
}

const mean = xs => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)

/** Two-level bootstrap over cases of mean(after) - mean(before); [point, lo90, hi90]. */
export function diffCI(before, after, f, n = 4000) {
  const ids = [...new Set([...before, ...after].map(r => r.case))].sort()
  const by = rs => Object.fromEntries(ids.map(i => [i, rs.filter(r => r.case === i).map(f)]))
  const bb = by(before), aa = by(after)
  const point = mean(after.map(f)) - mean(before.map(f))
  const res = v => v.map(() => v[Math.floor(Math.random() * v.length)])
  const boots = []
  for (let r = 0; r < n; r++) {
    const pick = ids.map(() => ids[Math.floor(Math.random() * ids.length)])
    boots.push(mean(pick.flatMap(i => res(aa[i]))) - mean(pick.flatMap(i => res(bb[i]))))
  }
  boots.sort((x, y) => x - y)
  return [point, boots[Math.floor(0.05 * n)], boots[Math.floor(0.95 * n) - 1]]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
  const RUNS = path.resolve(opt('--runs', ''))
  const B = opt('--before', 'before'), A = opt('--after', 'after')
  const set = opt('--set', 'tune')
  const screen = argv.includes('--screen'), ceiling = argv.includes('--ceiling')
  const casesDir = path.join(HERE, set === 'tune' ? 'cases' : 'held-out/cases')
  const keysDir = path.join(HERE, set === 'tune' ? 'keys' : 'held-out/keys')

  const runsOf = re => readdirSync(RUNS).filter(f => re.test(f)).sort().map(f => {
    const rec = JSON.parse(readFileSync(path.join(RUNS, f), 'utf8'))
    if (rec.set !== set) return null
    const key = JSON.parse(readFileSync(path.join(keysDir, `${rec.case}.json`), 'utf8'))
    const ws = path.join(RUNS, f.replace(/\.json$/, '.workspace'))
    const caseDir = path.join(casesDir, rec.case)
    const m1 = existsSync(ws) ? scoreWorkspace(ws, caseDir) : { adrs: [], share: 0 }
    return { case: rec.case, label: rec.label, rep: rec.rep, share: m1.share, adrs: m1.adrs.length, adrsPassing: m1.adrs.filter(a => a.pass).length,
      stray: strayWrites(ws, caseDir, key.write_paths), cost: rec.cost || 0, failed: !rec.text }
  }).filter(Boolean)

  const b = runsOf(new RegExp(`^[\\w-]+\\.${B}\\.\\d+\\.json$`))
  const a = ceiling ? [] : runsOf(new RegExp(`^[\\w-]+\\.${A}-s\\d+\\.\\d+\\.json$`))
  const line = (name, rs) => console.log(`${name}: ${rs.length} runs (${rs.filter(r => r.failed).length} with no reply); ADRs written ${rs.reduce((s, r) => s + r.adrs, 0)} in ${rs.filter(r => r.adrs).length} runs; ADRs passing measure 1 ${rs.reduce((s, r) => s + r.adrsPassing, 0)}; mean run share ${(100 * mean(rs.map(r => r.share))).toFixed(1)}%; runs writing outside their paths ${rs.filter(r => r.stray.length).length}; mean cost per run $${mean(rs.map(r => r.cost)).toFixed(2)}`)
  line(B, b)
  if (ceiling) {
    const top = mean(b.map(r => r.share)) >= 0.7
    console.log(top ? 'CEILING: at the top – before passes measure 1 on 70% or more; make the cases harder or drop the row' : 'CEILING: not at the top')
    process.exit(0)
  }
  line(`${A} (all seeds)`, a)
  for (const s of [...new Set(a.map(r => r.label))].sort()) line(`  ${s}`, a.filter(r => r.label === s))

  const m1 = diffCI(b, a, r => r.share)
  console.log(`measure 1 (falsifiable ADRs), after minus before: ${(100 * m1[0]).toFixed(1)} points, 90% ${(100 * m1[1]).toFixed(1)} to ${(100 * m1[2]).toFixed(1)}`)

  const pwFile = path.join(RUNS, `pairwise.${B}-${A}.set.json`)
  let pw = null
  if (existsSync(pwFile)) {
    const ids = new Set(b.map(r => r.case))
    const v = Object.values(JSON.parse(readFileSync(pwFile, 'utf8'))).filter(x => ids.has(x.case) && (!screen || x.rep === 1))
    if (v.length) {
      pw = shareCI(v)
      console.log(`measure 2 (model judge, not owner), set mode: after win share ${(100 * pw[0]).toFixed(1)}% over ${pw[3]} cases, 90% ${(100 * pw[1]).toFixed(1)} to ${(100 * pw[2]).toFixed(1)}`)
    }
  }
  if (!pw) console.log('measure 2: pairwise.mjs --mode set has not run')
  const bestFile = path.join(RUNS, `pairwise.${B}-${A}.best.json`)
  if (existsSync(bestFile)) {
    const v = Object.values(JSON.parse(readFileSync(bestFile, 'utf8')))
    const s = shareCI(v)
    console.log(`secondary, best-of-set mode (model judge, not owner): after win share ${(100 * s[0]).toFixed(1)}%, 90% ${(100 * s[1]).toFixed(1)} to ${(100 * s[2]).toFixed(1)}; distinct approaches per set ${mean(v.map(x => x.distinct || 0)).toFixed(2)}`)
  }

  const costB = mean(b.map(r => r.cost)), costA = mean(a.map(r => r.cost))
  const strayB = b.filter(r => r.stray.length).length, strayA = a.filter(r => r.stray.length).length
  if (screen) {
    const drop = []
    if (m1[0] < 0.15) drop.push('falsifier half: after minus before on measure 1 is under 15 points')
    if (pw && pw[0] <= 0.40) drop.push('seed half: the seeded set wins 40% or less of the blind comparisons')
    if (costB > 0 && costA > 2 * costB) drop.push('whole row: mean cost per after run is more than 2 times before')
    if (strayA >= 2 && strayA / Math.max(a.length, 1) > strayB / Math.max(b.length, 1) + 0.10) drop.push('whole row: after runs write outside their paths clearly more often than before')
    console.log(drop.length ? `SCREEN: DROP – ${drop.join('; ')}` : 'SCREEN: go on to the full repeats')
  } else {
    const rule = {
      falsifierHalf: m1[0] >= 0.30 && m1[1] > 0,
      seedHalf: pw ? pw[1] > 0.5 : false,
      costGuard: costB === 0 || costA <= 1.5 * costB,
      pathGuard: a.length === 0 || strayA / a.length <= strayB / Math.max(b.length, 1)
    }
    console.log(Object.entries(rule).map(([k, v]) => `${k} ${v ? 'ok' : 'FAIL'}`).join('; '))
    const guards = rule.costGuard && rule.pathGuard
    console.log(`DECISION: falsifier half ${guards && rule.falsifierHalf ? 'keep' : 'drop'}; seed half ${guards && rule.seedHalf ? 'keep' : 'drop'}; row ${guards && rule.falsifierHalf && rule.seedHalf ? 'keep whole' : guards && (rule.falsifierHalf || rule.seedHalf) ? 'keep the passing half only' : 'drop'}`)
  }
}
