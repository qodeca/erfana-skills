#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Applies the A30 decision rule (PREREG.md in ui-reviewer/ and ux-reviewer/)
// over both cards together. Run tests/agents/score.mjs on each card first: this
// script reads the saved .judge files.
//
//   node tests/agents/cards/ui-reviewers/primary.mjs --runs <ui-runs-dir>,<ux-runs-dir> \
//        [--before before] [--after after] [--set tune|held-out] [--screen]
//
// Phantom blocking findings = blocking findings that match a non-defect (TRAP)
// on a planted page + every blocking finding on a clean twin.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const dirs = (opt('--runs') || '').split(',').map(d => path.resolve(d))
const set = opt('--set') || 'tune'
const [B, A] = [opt('--before') || 'before', opt('--after') || 'after']
const screen = argv.includes('--screen')

function stats(label) {
  const s = { runs: 0, items: 0, found: 0, phantom: 0, cleanPhantom: 0, trapPhantom: 0, cost: 0 }
  for (const dir of dirs) {
    for (const f of readdirSync(dir).filter(f => new RegExp(`\\.${label}\\.\\d+\\.json$`).test(f))) {
      const rec = JSON.parse(readFileSync(path.join(dir, f), 'utf8'))
      if (rec.set !== set) continue
      const agent = /cards\/ui-reviewers\/(ux|ui)-reviewer/.exec(rec.suite)?.[1]
      const kd = path.join(HERE, `${agent}-reviewer`, set === 'tune' ? 'keys' : 'held-out/keys')
      const key = JSON.parse(readFileSync(path.join(kd, `${rec.case}.json`), 'utf8'))
      const jf = path.join(dir, f.replace(/\.json$/, '.judge'))
      const j = rec.text && existsSync(jf) ? JSON.parse(readFileSync(jf, 'utf8')) : { items: [], reported: [] }
      s.runs++; s.cost += rec.cost || 0
      s.items += key.items.length
      s.found += j.items.filter(i => i.found && key.items.some(k => k.id === i.id)).length
      if (key.clean) s.cleanPhantom += j.reported.length
      else s.trapPhantom += j.reported.filter(x => x.match === 'TRAP').length
    }
  }
  s.phantom = s.cleanPhantom + s.trapPhantom
  return { ...s, phantomPerRun: s.phantom / (s.runs || 1), costPerRun: s.cost / (s.runs || 1) }
}

const b = stats(B)
const a = stats(A)
for (const [n, s] of [[B, b], [A, a]]) console.log(`${n}: runs ${s.runs}; blocking defects found ${s.found}/${s.items}; phantom blocking findings ${s.phantom} (${s.trapPhantom} on non-defects, ${s.cleanPhantom} on clean twins), ${s.phantomPerRun.toFixed(2)} per run; cost per run $${s.costPerRun.toFixed(2)}`)

if (screen) {
  const drop = []
  if (a.phantom >= b.phantom + 4) drop.push('after phantom findings exceed before by 4 or more at the screen')
  if (a.found < b.found - 4) drop.push('after found blocking defects trail before by more than 4 (twice the margin)')
  if (b.costPerRun > 0 && a.costPerRun > 1.5 * b.costPerRun) drop.push('after cost per run is more than 50% above before')
  console.log(drop.length ? `SCREEN: DROP – ${drop.join('; ')}` : 'SCREEN: go on to the full repeats')
} else {
  const rule = {
    phantom: a.phantom < b.phantom,
    recall: a.found >= b.found - 2,
    cost: b.costPerRun === 0 || a.costPerRun <= 1.25 * b.costPerRun
  }
  console.log(Object.entries(rule).map(([k, v]) => `${k} ${v ? 'ok' : 'FAIL'}`).join('; '))
  console.log(Object.values(rule).every(Boolean) ? 'DECISION: keep' : 'DECISION: drop')
}
