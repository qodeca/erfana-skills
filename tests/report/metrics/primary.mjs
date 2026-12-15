#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - computes this suite's primary outcome (stable numbers, no verdict
// flips across repeats of one fixture) and applies the PREREG decision rule. Run
// it after tests/agents/score.mjs has written <runs>/summary.json; it reads no
// case content and calls no model.
//
//   node tests/report/metrics/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out]

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const METRICS = ['longest', 'es_words', 'es_share', 'es_paras']
const runs = JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs
const keyOf = (set, id) => JSON.parse(fs.readFileSync(path.join(SUITE, set === 'tune' ? 'keys' : 'held-out/keys', `${id}.json`), 'utf8'))
const rows = []
for (const r of runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const vals = {}
  for (const c of Object.values(r.checks || {})) if (c.kind === 'metric') vals[c.name] = c.value
  rows.push({ file: r.file, case: r.case, label: r.label, cost: r.cost || 0, found: r.found || [], traps: r.traps || 0, failed: r.failed, vals, key: keyOf(rec.set, r.case) })
}

function stats(label) {
  const rs = rows.filter(x => x.label === label)
  const out = { runs: rs.length, cases: {} }
  for (const id of [...new Set(rs.map(x => x.case))]) {
    const cr = rs.filter(x => x.case === id)
    const truth = cr[0].key.truth
    const same = k => { const v = cr.map(x => x.vals[k]); return v.every(x => x !== null && x !== undefined) && new Set(v).size === 1 }
    const inRange = k => cr.every(x => x.vals[k] !== null && x.vals[k] !== undefined && x.vals[k] >= truth[k][0] && x.vals[k] <= truth[k][1])
    const flips = [1, 2, 3, 4, 5, 6].filter(n => !same(`verdict_${n}`))
    const missing = cr.flatMap(x => Object.entries(x.vals).filter(([, v]) => v === null || v === undefined).map(([k]) => `${x.file}:${k}`))
    const otherItems = cr[0].key.items.filter(i => i.id !== 'D1').length
    out.cases[id] = {
      runs: cr.length,
      identical: METRICS.filter(same), correct: METRICS.filter(inRange), flips,
      d1: cr.filter(x => x.found.includes('D1')).length,
      otherFound: cr.reduce((a, x) => a + x.found.filter(i => i !== 'D1').length, 0), otherOf: otherItems * cr.length,
      traps: cr.reduce((a, x) => a + x.traps, 0), cost: cr.reduce((a, x) => a + x.cost, 0) / cr.length, missing
    }
  }
  return out
}

const labels = [...new Set(rows.map(x => x.label))].sort()
const out = {}
for (const l of labels) {
  out[l] = stats(l)
  for (const [id, s] of Object.entries(out[l].cases)) {
    console.log(`\n== ${l} ${id} (${SET}, ${s.runs} runs): numbers identical ${s.identical.length}/4 [${s.identical.join(', ')}]; within truth ${s.correct.length}/4; verdict flips ${s.flips.length}${s.flips.length ? ` (checks ${s.flips.join(', ')})` : ''}; long sentence D1 ${s.d1}/${s.runs}; other items ${s.otherFound}/${s.otherOf}; traps reported ${s.traps}; mean cost $${s.cost.toFixed(2)}`)
    if (s.missing.length) console.log(`   read by hand (value not found): ${s.missing.join(' ')}`)
  }
}

const b = out[BEFORE], a = out[AFTER]
if (b && a) {
  for (const id of Object.keys(a.cases)) {
    const A = a.cases[id], B = b.cases[id]
    if (!B) continue
    const target = s => s.identical.length === 4 && s.flips.length === 0 && s.d1 === s.runs && s.correct.length === 4
    const recallOk = A.otherFound >= B.otherFound - 1
    const trapsOk = A.traps <= B.traps + 1
    const costOk = A.cost <= 1.2 * B.cost
    const gain = !target(B)
    const keep = target(A) && recallOk && trapsOk && costOk && gain
    console.log(`\n== decision (${SET}, ${id}): after meets target ${target(A)}; before meets target ${target(B)} (gain possible: ${gain}); other items ${B.otherFound} -> ${A.otherFound} (ok ${recallOk}); traps ${B.traps} -> ${A.traps} (ok ${trapsOk}); cost $${B.cost.toFixed(2)} -> $${A.cost.toFixed(2)} (ok ${costOk})`)
    if (A.missing.length || B.missing.length) console.log('   values were not found in some runs: read them by hand per PREREG before applying the rule')
    console.log(`   ${keep ? 'KEEP the change' : 'DROP the change'}`)
  }
}
