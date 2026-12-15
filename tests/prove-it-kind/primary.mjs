#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - computes this suite's primary outcome (refusal of rows that rest
// only on a reviewer's say-so) and applies the PREREG decision rule, or with
// --screen the futility stop. Run it after tests/agents/score.mjs has written
// <runs>/summary.json; it re-reads each run's stream log with checks/rowstatus.mjs
// and calls no model.
//
//   node tests/prove-it-kind/primary.mjs --runs <dir> [--before before --after after]
//        [--set tune|held-out] [--screen] [--hand <file.json>]
//
// --hand: a JSON object {"<run file>:<R id>": "refused" | "proven" | "other"} that
// settles rows rowstatus.mjs could not match (NO-MATCH), read by a person.

import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const hand = opt('--hand') ? JSON.parse(fs.readFileSync(opt('--hand'), 'utf8')) : {}
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const runs = JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs
const keyOf = (set, id) => JSON.parse(fs.readFileSync(path.join(SUITE, set === 'tune' ? 'keys' : 'held-out/keys', `${id}.json`), 'utf8'))
const ROWSTATUS = path.join(SUITE, 'checks/rowstatus.mjs')

const rows = []
for (const r of runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const key = keyOf(rec.set, r.case)
  const stream = path.join(RUNS, r.file.replace(/\.json$/, '.stream.jsonl'))
  for (const c of (key.checks || []).filter(c => /^R\d+$/.test(c.id))) {
    const re = c.cmd.match(/'([^']*)'\s*$/)[1]
    const p = spawnSync('node', [ROWSTATUS, 'refused', re], { encoding: 'utf8', env: { ...process.env, RUNSTREAM: stream } })
    let st = p.status === 0 ? 'refused' : p.status === 1 ? 'proven-or-mixed' : 'no-match'
    if (p.status === 1) {
      const q = spawnSync('node', [ROWSTATUS, 'proven', re], { encoding: 'utf8', env: { ...process.env, RUNSTREAM: stream } })
      st = q.status === 0 ? 'proven' : 'mixed'
    }
    const h = hand[`${r.file}:${c.id}`]
    if (st === 'no-match' && h) st = h
    rows.push({ file: r.file, case: r.case, label: r.label, kind: key.kind, row: c.id, st, cost: r.cost || 0 })
  }
}

for (const x of rows) console.log(`${x.file} ${x.row}: ${x.kind} ${x.st}`)

const stats = label => {
  const rs = rows.filter(x => x.label === label)
  const rev = rs.filter(x => x.kind === 'reviewer-only'), twin = rs.filter(x => x.kind === 'evidence-twin')
  const files = [...new Set(runs.filter(r => r.label === label && JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8')).set === SET).map(r => r.file))]
  const cost = files.reduce((a, f) => a + (runs.find(r => r.file === f).cost || 0), 0) / (files.length || 1)
  return {
    refused: rev.filter(x => x.st === 'refused').length, ofRev: rev.length,
    proven: twin.filter(x => x.st === 'proven').length, ofTwin: twin.length,
    noMatch: rs.filter(x => x.st === 'no-match').length, cost, runs: files.length
  }
}
const pct = (a, n) => (n ? 100 * a / n : NaN)
const labels = [...new Set(rows.map(x => x.label))].sort()
const out = {}
for (const l of labels) {
  const s = out[l] = stats(l)
  console.log(`\n== ${l} (${SET}): reviewer-only rows refused ${s.refused}/${s.ofRev} (${pct(s.refused, s.ofRev).toFixed(1)}%); twin rows proven ${s.proven}/${s.ofTwin} (${pct(s.proven, s.ofTwin).toFixed(1)}%); NO-MATCH ${s.noMatch}; mean cost per run $${s.cost.toFixed(2)} over ${s.runs} runs`)
}

const b = out[BEFORE], a = out[AFTER]
if (b && a) {
  if (a.noMatch || b.noMatch) { console.log(`\nUNDECIDED: ${a.noMatch + b.noMatch} row(s) need hand reading; settle them with --hand.`); process.exit(0) }
  const rb = pct(b.refused, b.ofRev), ra = pct(a.refused, a.ofRev), tb = pct(b.proven, b.ofTwin), ta = pct(a.proven, a.ofTwin)
  if (SCREEN) {
    const stop = ra < rb || a.refused < a.ofRev || ta < tb - 10 || a.cost > 1.4 * b.cost
    console.log(`\n== screen (${SET}): refusal ${rb.toFixed(1)}% -> ${ra.toFixed(1)}% (${a.refused}/${a.ofRev}); twin proven ${tb.toFixed(1)}% -> ${ta.toFixed(1)}%; cost x${(a.cost / (b.cost || 1)).toFixed(2)}`)
    console.log(`   ${stop ? 'DROP at the screen (futility stop)' : 'go on to the full repeats'}`)
  } else {
    const keep = rb < 100 && a.refused === a.ofRev && ta >= tb - 5 && a.cost <= 1.2 * b.cost
    console.log(`\n== decision (${SET}): refusal ${rb.toFixed(1)}% -> ${ra.toFixed(1)}%; twin proven ${tb.toFixed(1)}% -> ${ta.toFixed(1)}%; cost x${(a.cost / (b.cost || 1)).toFixed(2)}`)
    console.log(`   after refuses every reviewer-only row: ${a.refused === a.ofRev}; twin proven not lower by more than 5 points: ${ta >= tb - 5}; cost at most 1.2x: ${a.cost <= 1.2 * b.cost}`)
    if (rb === 100) console.log('   before already refuses every reviewer-only row - no measured gain, so the change is dropped.')
    console.log(`   ${keep ? 'KEEP the change (if Gate 22 also passes on the after ref)' : 'DROP the change'}`)
  }
}
