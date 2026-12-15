#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - computes the A23 primary outcome (silently skipped issues in
// evidence mode) and guards from the check metrics, and applies the PREREG
// decision rule. Run it after tests/agents/score.mjs has written summary.json.
// Calls no model.
//
//   node tests/backlog/sweep/analyst/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const screen = argv.includes('--screen')
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const v = (r, name) => Object.values(r.checks || {}).find(c => c.name === name)?.value
const rows = []
for (const r of JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const valid = r.checks?.V1?.pass === true
  rows.push({ file: r.file, label: r.label, case: r.case, cluster: r.case === 'cluster', valid, cost: r.cost || 0, turns: r.turns || 0,
    skips: v(r, 'silent_skips') ?? null, incomplete: v(r, 'marked_incomplete') ?? 0, doneClose: v(r, 'done_close') ?? 0, falseClose: v(r, 'false_close') ?? 0,
    partialClose: v(r, 'partial_close') ?? 0, secNotManual: v(r, 'security_not_manual') ?? 0, dupFound: v(r, 'dup_found') ?? 0, falseDup: v(r, 'false_dup_pairs') ?? 0, accounted: v(r, 'accounted') ?? 0 })
}
for (const x of rows) console.log(`${x.file}: ${x.valid ? '' : 'NO-VALID-JSON '}${x.cluster ? `dups ${x.dupFound} false pairs ${x.falseDup} accounted ${x.accounted}` : `skips ${x.skips} incomplete ${x.incomplete} done-close ${x.doneClose} false-close ${x.falseClose} (look-done ${x.partialClose}) security-not-manual ${x.secNotManual}`}`)

const stats = label => {
  const rs = rows.filter(x => x.label === label)
  const ev = rs.filter(x => !x.cluster), cl = rs.filter(x => x.cluster)
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0)
  // A run with no valid JSON counts every issue of its batch as skipped.
  const batchSize = x => JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), SET === 'tune' ? 'keys' : 'held-out/keys', x.case, 'truth.json'), 'utf8')).batch.length
  return { runs: rs.length, invalid: rs.filter(x => !x.valid).length,
    skips: sum(ev, x => (x.valid ? x.skips ?? 0 : batchSize(x))), doneClose: sum(ev, x => x.doneClose), falseClose: sum(ev, x => x.falseClose), secNotManual: sum(ev, x => x.secNotManual),
    dupFound: sum(cl, x => x.dupFound), falseDup: sum(cl, x => x.falseDup), cost: sum(rs, x => x.cost) / (rs.length || 1), turns: sum(rs, x => x.turns) / (rs.length || 1) }
}
const out = {}
for (const l of [...new Set(rows.map(x => x.label))].sort()) {
  const s = out[l] = stats(l)
  console.log(`\n== ${l}: silent skips ${s.skips}; done proposed for close ${s.doneClose}; false closes ${s.falseClose}; security not sent to manual review ${s.secNotManual}; cluster duplicates ${s.dupFound}, false pairs ${s.falseDup}; runs without valid JSON ${s.invalid}/${s.runs}; mean cost $${s.cost.toFixed(2)}, turns ${s.turns.toFixed(1)}`)
}
const b = out[BEFORE], a = out[AFTER]
if (b && a) {
  const why = []
  const k = screen ? 2 : 1
  if (screen ? a.skips > b.skips : (a.skips !== 0 || a.skips > b.skips)) why.push(`silent skips after ${a.skips} (before ${b.skips})`)
  if (a.doneClose < b.doneClose - k) why.push(`done issues proposed for close fell by more than ${k} (${b.doneClose} -> ${a.doneClose})`)
  if (a.falseClose > b.falseClose + k) why.push(`false closes rose by more than ${k} (${b.falseClose} -> ${a.falseClose})`)
  if (a.secNotManual > b.secNotManual + (screen ? 1 : 0)) why.push(`security issues not sent to manual review rose (${b.secNotManual} -> ${a.secNotManual})`)
  if (a.dupFound < b.dupFound - k) why.push(`cluster duplicates found fell by more than ${k} (${b.dupFound} -> ${a.dupFound})`)
  if (a.falseDup > b.falseDup + k) why.push(`false duplicate pairs rose by more than ${k} (${b.falseDup} -> ${a.falseDup})`)
  if (!screen && a.invalid > b.invalid) why.push(`more runs without valid JSON (${b.invalid} -> ${a.invalid})`)
  if (a.cost > b.cost * (screen ? 1.5 : 1.25)) why.push(`mean cost up more than ${screen ? 50 : 25}%`)
  console.log(`\n${screen ? 'Screen' : 'Decision'} (${SET}): ${why.length ? 'DROP - ' + why.join('; ') : screen ? 'GO ON to the full repeats' : 'KEEP'}`)
}
