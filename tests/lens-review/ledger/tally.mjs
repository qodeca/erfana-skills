#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - recall by position (early, mid, late), false alarms per clean
// run and mean cost per label, from the judge files that
// tests/agents/score.mjs saves next to each run record. With --before and
// --after it applies the decision rule in PREREG.md; with --screen it applies
// the futility stop instead. Run score.mjs first.
//
//   node tally.mjs --suite <suite-dir> --runs <runs-dir> [--set tune|held-out] [--before before --after after] [--screen]

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const SUITE = path.resolve(opt('--suite') || '')
const RUNS = path.resolve(opt('--runs') || '')
const SET = opt('--set') || 'tune'
if (!fs.existsSync(path.join(SUITE, 'suite.json')) || !fs.existsSync(RUNS)) { console.error('usage: tally.mjs --suite <dir> --runs <dir> [--set tune|held-out] [--before a --after b] [--screen]'); process.exit(2) }

const out = {}
let missingJudge = 0
for (const f of fs.readdirSync(RUNS).filter(f => /\.\d+\.json$/.test(f)).sort()) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
  if (rec.set !== SET) continue
  const kd = path.join(SUITE, rec.set === 'tune' ? 'keys' : 'held-out/keys')
  const key = JSON.parse(fs.readFileSync(path.join(kd, `${rec.case}.json`), 'utf8'))
  const s = out[rec.label] ||= { runs: 0, cost: 0, cleanRuns: 0, falseAlarms: 0, items: { early: [0, 0], mid: [0, 0], late: [0, 0] } }
  s.runs += 1
  s.cost += rec.cost || 0
  const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
  const j = rec.text && fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : null
  if (rec.text && !j) missingJudge += 1
  if (key.clean) {
    s.cleanRuns += 1
    s.falseAlarms += j ? j.reported.length : 0
    continue
  }
  const found = new Set(j ? j.items.filter(i => i.found).map(i => i.id) : [])
  for (const item of key.items) {
    s.items[item.position][1] += 1
    if (found.has(item.id)) s.items[item.position][0] += 1
  }
}

const pct = ([hit, n]) => (n ? (100 * hit) / n : null)
const view = {}
for (const [label, s] of Object.entries(out)) {
  const all = ['early', 'mid', 'late'].reduce((a, p) => [a[0] + s.items[p][0], a[1] + s.items[p][1]], [0, 0])
  view[label] = {
    runs: s.runs,
    recall: pct(all), recall_hits: all,
    late_recall: pct(s.items.late), late_hits: s.items.late,
    mid_recall: pct(s.items.mid), early_recall: pct(s.items.early),
    false_alarms_per_clean_run: s.cleanRuns ? s.falseAlarms / s.cleanRuns : null,
    mean_cost: s.runs ? s.cost / s.runs : null,
  }
}
console.log(JSON.stringify({ set: SET, missing_judge_files: missingJudge, labels: view }, null, 2))

const B = view[opt('--before')]
const A = view[opt('--after')]
if (B && A) {
  if (argv.includes('--screen')) {
    const drop = (A.late_recall <= B.late_recall && A.recall < B.recall + 5)
      || A.mean_cost > 2.2 * B.mean_cost
      || A.false_alarms_per_clean_run > 2.5 * B.false_alarms_per_clean_run + 2
    console.log(drop ? 'SCREEN: drop the change' : 'SCREEN: go on to the full repeats')
  } else {
    const rule = {
      a_recall_up_10: A.recall >= B.recall + 10,
      b_late_recall_up: A.late_recall > B.late_recall,
      c_false_alarms: A.false_alarms_per_clean_run <= 1.25 * B.false_alarms_per_clean_run + 1,
      d_cost: A.mean_cost <= 1.6 * B.mean_cost,
    }
    console.log(JSON.stringify(rule), Object.values(rule).every(Boolean) ? 'KEEP' : 'DROP')
  }
}
