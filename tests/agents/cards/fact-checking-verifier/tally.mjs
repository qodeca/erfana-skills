#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - per-claim outcomes for a verifier suite, from the judge files
// that tests/agents/score.mjs saves next to each run record.
//
//   node tally.mjs --suite <suite-dir> --runs <runs-dir> [--set tune|held-out]
//
// Every key item has "expect": "flag" (a wrong claim) or "verified" (a right
// claim). A flag item the judge marked found is a hit. A verified item the
// judge did not mark found is a false flag (the output ruled a right claim
// anything other than Verified, or left it out). Prints one JSON object per
// label with the counts and the two primary rates. Run score.mjs first.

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
  const s = out[rec.label] ||= { runs: 0, noOutput: 0, flagItems: 0, hits: 0, verifiedItems: 0, falseFlags: 0, misses: [], falseFlagList: [] }
  s.runs++
  const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
  // A run with no output scores every flag item as missed and every verified item as a false flag.
  let found = new Set()
  if (!rec.text) s.noOutput++
  else if (fs.existsSync(jf)) found = new Set(JSON.parse(fs.readFileSync(jf, 'utf8')).items.filter(i => i.found).map(i => i.id))
  else { missingJudge++; s.runs--; continue }
  for (const it of key.items || []) {
    if (it.expect === 'flag') { s.flagItems++; if (found.has(it.id)) s.hits++; else s.misses.push(`${rec.case}#${rec.rep}:${it.id}`) }
    else if (it.expect === 'verified') { s.verifiedItems++; if (!found.has(it.id)) { s.falseFlags++; s.falseFlagList.push(`${rec.case}#${rec.rep}:${it.id}`) } }
    else throw new Error(`${rec.case}: item ${it.id} has no expect field`)
  }
}
for (const s of Object.values(out)) {
  s.flagRecall = s.flagItems ? +(s.hits / s.flagItems).toFixed(4) : null
  s.falseFlagRate = s.verifiedItems ? +(s.falseFlags / s.verifiedItems).toFixed(4) : null
  s.falseFlagsPer10Right = s.verifiedItems ? +(10 * s.falseFlags / s.verifiedItems).toFixed(3) : null
}
if (missingJudge) console.error(`warning: ${missingJudge} run(s) have output but no judge file; run score.mjs first`)
console.log(JSON.stringify(out, null, 2))
