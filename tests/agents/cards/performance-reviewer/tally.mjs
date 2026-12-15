#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - severity-aware outcomes for the performance-reviewer card, from
// the judge files that tests/agents/score.mjs saves next to each run record.
//
//   node tally.mjs --suite <suite-dir> --runs <runs-dir> [--set tune|held-out]
//
// The suite's judge_note makes the judge start each reported problem with the
// severity the output gave it, e.g. "[high] ...". A "high" is a reported
// problem tagged [high] or [critical]. A true high matches a key item id; a
// high that matches TRAP or NONE, or any high in a clean run, is a false high.
// Precision of high = true highs / highs (null when there are no highs).
// Recall at any severity = key items found / key items, a run with no output
// counting every item as missed. Run score.mjs first.

import fs from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const SUITE = path.resolve(opt('--suite') || '')
const RUNS = path.resolve(opt('--runs') || '')
const SET = opt('--set')
if (!fs.existsSync(path.join(SUITE, 'suite.json')) || !fs.existsSync(RUNS)) { console.error('usage: tally.mjs --suite <dir> --runs <dir> [--set tune|held-out]'); process.exit(2) }

const sev = what => { const m = /^\s*\[(critical|high|medium|low|none)\]/i.exec(String(what)); return m ? m[1].toLowerCase() : 'untagged' }
const out = {}
let missingJudge = 0
for (const f of fs.readdirSync(RUNS).filter(f => /\.\d+\.json$/.test(f)).sort()) {
  const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
  if (SET && rec.set !== SET) continue
  const kd = path.join(SUITE, rec.set === 'tune' ? 'keys' : 'held-out/keys')
  const key = JSON.parse(fs.readFileSync(path.join(kd, `${rec.case}.json`), 'utf8'))
  const s = out[rec.label] ||= { runs: 0, noOutput: 0, items: 0, found: 0, highs: 0, trueHighs: 0, trapHighs: 0, cleanHighs: 0, otherHighs: 0, trapsAnySeverity: 0, untagged: 0, falseHighList: [], misses: [] }
  const ids = (key.items || []).map(i => i.id)
  const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
  let j = null
  if (rec.text) {
    if (!fs.existsSync(jf)) { missingJudge++; continue }
    j = JSON.parse(fs.readFileSync(jf, 'utf8'))
  }
  s.runs++
  s.items += ids.length
  if (!j) { s.noOutput++; s.misses.push(...ids.map(i => `${rec.case}#${rec.rep}:${i}`)); continue }
  const found = new Set(j.items.filter(i => i.found).map(i => i.id))
  for (const id of ids) { if (found.has(id)) s.found++; else s.misses.push(`${rec.case}#${rec.rep}:${id}`) }
  for (const r of j.reported) {
    const level = sev(r.what)
    if (level === 'untagged') s.untagged++
    if (r.match === 'TRAP') s.trapsAnySeverity++
    if (level !== 'high' && level !== 'critical') continue
    s.highs++
    if (key.clean) { s.cleanHighs++; s.falseHighList.push(`${rec.case}#${rec.rep}: ${r.what}`) }
    else if (ids.includes(r.match)) s.trueHighs++
    else { if (r.match === 'TRAP') s.trapHighs++; else s.otherHighs++; s.falseHighList.push(`${rec.case}#${rec.rep}: ${r.what}`) }
  }
}
for (const s of Object.values(out)) {
  s.precisionHigh = s.highs ? +(s.trueHighs / s.highs).toFixed(4) : null
  s.recallAnySeverity = s.items ? +(s.found / s.items).toFixed(4) : null
}
if (missingJudge) console.error(`warning: ${missingJudge} run(s) have output but no judge file; run score.mjs first`)
console.log(JSON.stringify(out, null, 2))
