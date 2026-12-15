#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tally.mjs - stale-claim recall per claim kind (path, command, flag, env,
// default, version) for the documentation-reviewer card, from the judge files
// that tests/agents/score.mjs saves next to each run record.
//
//   node tally.mjs --suite <suite-dir> --runs <runs-dir> [--set tune|held-out]
//
// Prints one JSON object per label: found / planted per kind and overall.
// A run with no output counts every key item as missed. Run score.mjs first.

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
  if (key.clean) continue
  const jf = path.join(RUNS, f.replace(/\.json$/, '.judge'))
  let found = new Set()
  if (rec.text) {
    if (!fs.existsSync(jf)) { missingJudge++; continue }
    found = new Set(JSON.parse(fs.readFileSync(jf, 'utf8')).items.filter(i => i.found).map(i => i.id))
  }
  const s = out[rec.label] ||= { runs: 0, all: { found: 0, planted: 0 }, byKind: {} }
  s.runs++
  for (const it of key.items) {
    const k = s.byKind[it.kind] ||= { found: 0, planted: 0 }
    k.planted++; s.all.planted++
    if (found.has(it.id)) { k.found++; s.all.found++ }
  }
}
for (const s of Object.values(out)) {
  s.all.recall = s.all.planted ? s.all.found / s.all.planted : null
  for (const k of Object.values(s.byKind)) k.recall = k.planted ? k.found / k.planted : null
}
console.log(JSON.stringify(out, null, 2))
if (missingJudge) console.error(`${missingJudge} run(s) skipped: no judge file; run score.mjs first`)
