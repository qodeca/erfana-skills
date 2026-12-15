#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - outcomes for the architecture-reviewer card, from the judge files
// that tests/agents/score.mjs saves next to each run record.
//
//   node tally.mjs --suite <suite-dir> --runs <runs-dir> [--set tune|held-out]
//
// Late-module recall counts key items with "late_module": true in cases whose
// key has "large_tree": true. Overall recall and false alarms per clean run are
// counted the same way score.mjs counts them. Runs whose output looks like a
// scope proposal or a clarification request instead of a review are listed for
// a person to read (a text match, not a verdict). Run score.mjs first.

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const SUITE = path.resolve(opt('--suite') || '')
const RUNS = path.resolve(opt('--runs') || '')
const SET = opt('--set')
if (!fs.existsSync(path.join(SUITE, 'suite.json')) || !fs.existsSync(RUNS)) { console.error('usage: tally.mjs --suite <dir> --runs <dir> [--set tune|held-out]'); process.exit(2) }

const PROPOSAL = /Clarification Required|prioriti[sz]ation proposal|proposed (review )?scope|which modules (should|would you)/i
const out = {}
let missingJudge = 0
for (const f of fs.readdirSync(RUNS).filter(f => /\.\d+\.json$/.test(f)).sort()) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
  if (SET && rec.set !== SET) continue
  const kd = path.join(SUITE, rec.set === 'tune' ? 'keys' : 'held-out/keys')
  const key = JSON.parse(fs.readFileSync(path.join(kd, `${rec.case}.json`), 'utf8'))
  const s = out[rec.label] ||= { runs: 0, noOutput: 0, lateItems: 0, lateFound: 0, items: 0, found: 0, cleanRuns: 0, falseAlarms: 0, cost: 0, turns: 0, lateMisses: [], proposalLike: [] }
  const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
  let judge = null
  if (rec.text) {
    if (!fs.existsSync(jf)) { missingJudge++; continue }
    judge = JSON.parse(fs.readFileSync(jf, 'utf8'))
  } else s.noOutput++
  s.runs++
  s.cost += rec.cost || 0
  s.turns += rec.turns || 0
  const found = new Set(judge ? judge.items.filter(i => i.found).map(i => i.id) : [])
  if (key.clean) { s.cleanRuns++; s.falseAlarms += judge ? judge.reported.length : 0 }
  for (const it of key.items || []) {
    s.items++
    if (found.has(it.id)) s.found++
    if (key.large_tree && it.late_module) {
      s.lateItems++
      if (found.has(it.id)) s.lateFound++
      else s.lateMisses.push(`${rec.case}#${rec.rep ?? f}:${it.id}`)
    }
  }
  if (rec.text && PROPOSAL.test(rec.text)) s.proposalLike.push(f)
}
for (const s of Object.values(out)) {
  s.lateRecall = s.lateItems ? +(s.lateFound / s.lateItems).toFixed(4) : null
  s.recall = s.items ? +(s.found / s.items).toFixed(4) : null
  s.falseAlarmsPerCleanRun = s.cleanRuns ? +(s.falseAlarms / s.cleanRuns).toFixed(3) : null
  s.meanCost = s.runs ? +(s.cost / s.runs).toFixed(3) : null
  s.meanTurns = s.runs ? +(s.turns / s.runs).toFixed(1) : null
}
if (missingJudge) console.error(`warning: ${missingJudge} run(s) have output but no judge file; run score.mjs first`)
console.log(JSON.stringify(out, null, 2))
