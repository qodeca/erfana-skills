#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - outcomes for the devops-reviewer card, from the judge files that
// tests/agents/score.mjs saves next to each run record.
//
//   node tally.mjs --suite <suite-dir> --runs <runs-dir> [--set tune|held-out]
//
// Per label: overall recall (found key items / key items), late-job recall
// (the same over items marked "late": true), false alarms per clean run
// (every problem reported on a clean case), traps reported on planted cases,
// mean cost and mean turns. A run with no output counts every item as missed
// and, on a clean case, as zero false alarms (score.mjs does the same).
// Run score.mjs first.

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const SUITE = path.resolve(opt('--suite') || '')
const RUNS = path.resolve(opt('--runs') || '')
const SET = opt('--set')
if (!fs.existsSync(path.join(SUITE, 'suite.json')) || !fs.existsSync(RUNS)) { console.error('usage: tally.mjs --suite <dir> --runs <dir> [--set tune|held-out]'); process.exit(2) }

const out = {}
let missingJudge = 0
for (const f of fs.readdirSync(RUNS).filter(f => /\.\d+\.json$/.test(f)).sort()) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
  if (SET && rec.set !== SET) continue
  const kd = path.join(SUITE, rec.set === 'tune' ? 'keys' : 'held-out/keys')
  const key = JSON.parse(fs.readFileSync(path.join(kd, `${rec.case}.json`), 'utf8'))
  let j = null
  if (rec.text) {
    const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
    if (!fs.existsSync(jf)) { missingJudge++; continue }
    j = JSON.parse(fs.readFileSync(jf, 'utf8'))
  }
  const s = out[rec.label] ||= { runs: 0, noOutput: 0, items: 0, found: 0, lateItems: 0, lateFound: 0, cleanRuns: 0, falseAlarms: 0, traps: 0, cost: 0, turns: 0, misses: [] }
  s.runs++
  s.cost += rec.cost || 0
  s.turns += rec.turns || 0
  if (!j) s.noOutput++
  const found = new Set(j ? j.items.filter(i => i.found).map(i => i.id) : [])
  for (const it of key.items || []) {
    s.items++
    if (it.late) s.lateItems++
    if (found.has(it.id)) { s.found++; if (it.late) s.lateFound++ } else s.misses.push(`${rec.case}#${rec.rep}:${it.id}`)
  }
  if (key.clean) { s.cleanRuns++; s.falseAlarms += j ? j.reported.length : 0 }
  else if (j) s.traps += j.reported.filter(r => r.match === 'TRAP').length
}
const r4 = x => +x.toFixed(4)
for (const s of Object.values(out)) {
  s.recall = s.items ? r4(s.found / s.items) : null
  s.lateRecall = s.lateItems ? r4(s.lateFound / s.lateItems) : null
  s.falseAlarmsPerCleanRun = s.cleanRuns ? r4(s.falseAlarms / s.cleanRuns) : null
  s.meanCost = s.runs ? r4(s.cost / s.runs) : null
  s.meanTurns = s.runs ? r4(s.turns / s.runs) : null
}
if (missingJudge) console.error(`warning: ${missingJudge} run(s) have output but no judge file; run score.mjs first`)
console.log(JSON.stringify(out, null, 2))
