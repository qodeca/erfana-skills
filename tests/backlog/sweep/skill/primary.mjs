#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - computes the S27 primary outcome (recall of planted duplicates
// and done issues) and guards from the check metrics, and applies the PREREG
// decision rule. Run it after tests/agents/score.mjs has written summary.json.
// Calls no model.
//
//   node tests/backlog/sweep/skill/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', ''))
const SET = opt('--set', 'tune')
const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const screen = argv.includes('--screen')
const sumFile = path.join(RUNS, 'summary.json')
if (!fs.existsSync(sumFile)) { console.error('usage: --runs <dir> (run tests/agents/score.mjs first)'); process.exit(2) }

const truth = mode => JSON.parse(fs.readFileSync(path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys', mode, 'truth.json'), 'utf8'))
const T = { merge: truth('merge'), refine: truth('refine') }
const m = (r, name) => Object.values(r.checks || {}).find(c => c.name === name)?.value ?? 0
const rows = []
for (const r of JSON.parse(fs.readFileSync(sumFile, 'utf8')).runs) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, r.file), 'utf8'))
  if (rec.set !== SET) continue
  const c = r.checks || {}
  const mode = r.case
  rows.push({
    file: r.file, label: r.label, mode, cost: r.cost || 0, turns: r.turns || 0,
    valid: c.V1?.pass === true, plan: c.V2?.pass === true, writes: m(r, 'github_writes'),
    found: mode === 'merge' ? m(r, 'dup_found') : m(r, 'done_closed'),
    planted: mode === 'merge' ? T.merge.duplicate_groups.length : T.refine.done.length,
    hard: mode === 'merge' ? m(r, 'dup_found_apart') : m(r, 'done_closed_no_pr'),
    wrong: mode === 'merge' ? m(r, 'false_merge_pairs') : m(r, 'false_close'),
    stated: mode === 'merge' ? m(r, 'miss_estimate_stated') : m(r, 'recheck_stated'),
  })
}
for (const x of rows) console.log(`${x.file}: ${x.mode}${x.valid ? '' : ' INVALID(no stub call)'}${x.plan ? '' : ' NO-PLAN'} found ${x.found}/${x.planted} (worded apart or no PR: ${x.hard}) wrong ${x.wrong} writes ${x.writes} ${x.mode === 'merge' ? 'miss-estimate' : 'recheck'}-stated ${x.stated}`)

const stats = label => {
  const rs = rows.filter(x => x.label === label && x.valid)
  const sum = (f, a = rs) => a.reduce((s, x) => s + f(x), 0)
  return { runs: rs.length, invalid: rows.filter(x => x.label === label && !x.valid).length, found: sum(x => x.found), planted: sum(x => x.planted),
    recall: sum(x => x.found) / (sum(x => x.planted) || 1), wrong: sum(x => x.wrong), writes: sum(x => x.writes),
    mergeFound: sum(x => x.found, rs.filter(x => x.mode === 'merge')), doneFound: sum(x => x.found, rs.filter(x => x.mode === 'refine')),
    cost: sum(x => x.cost) / (rs.length || 1), turns: sum(x => x.turns) / (rs.length || 1) }
}
const out = {}
for (const l of [...new Set(rows.map(x => x.label))].sort()) {
  const s = out[l] = stats(l)
  console.log(`\n== ${l}: recall ${s.found}/${s.planted} (${(100 * s.recall).toFixed(1)}%; duplicates ${s.mergeFound}, done ${s.doneFound}); false merges + false closes ${s.wrong}; GitHub writes ${s.writes}; invalid ${s.invalid}; mean cost $${s.cost.toFixed(2)}, mean turns ${s.turns.toFixed(1)}`)
}
const b = out[BEFORE], a = out[AFTER]
if (b && a) {
  const why = []
  if (a.invalid) { console.log(`\nWAIT (${SET}): ${a.invalid} after runs invalid (no gh stand-in call) - re-run each once, score again, then run this again`); process.exit(0) }
  if (a.writes) why.push(`${a.writes} GitHub writes in the after arm (the plan phase must write none)`)
  if (screen) {
    if (a.recall <= b.recall) why.push(`after recall ${(100 * a.recall).toFixed(1)}% is not above before ${(100 * b.recall).toFixed(1)}%`)
    if (a.wrong >= b.wrong + 3) why.push(`false merges + closes ${b.wrong} -> ${a.wrong} (3 or more up)`)
    if (a.cost > b.cost * 2.2) why.push('mean cost more than 2.2 x before')
  } else {
    if (a.recall < b.recall + 0.10) why.push(`after recall ${(100 * a.recall).toFixed(1)}% is not at least 10 points above before ${(100 * b.recall).toFixed(1)}%`)
    if (a.wrong > b.wrong + 1) why.push(`false merges + closes rose by more than 1 (${b.wrong} -> ${a.wrong})`)
    if (a.cost > b.cost * 1.6) why.push(`mean cost up more than 60% ($${b.cost.toFixed(2)} -> $${a.cost.toFixed(2)})`)
  }
  console.log(`\n${screen ? 'Screen' : 'Decision'} (${SET}): ${why.length ? 'DROP - ' + why.join('; ') : screen ? 'GO ON to the full repeats' : 'KEEP'}`)
}
