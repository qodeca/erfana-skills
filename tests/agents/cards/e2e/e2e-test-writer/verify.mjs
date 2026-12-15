#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - proves this card's cases and keys without a model (Node standard
// library only; never run by the harness). Usage: node verify.mjs [base id ...]
//
// For each base (a flaky case and its stable twin):
//  - the twin is the flaky case with exactly the one flake patch applied;
//  - src.sha256 in each key matches the case's src/ files; mutants apply once in both;
//  - the reference suite (keys/<flaky id>/reference/) passes all 30 stability
//    runs and kills every mutant (3 of 3 runs) in BOTH variants, measured by the
//    same scorer the harness uses (keys/_checks/e2e-score.mjs);
//  - a plausible single-run test (keys/<flaky id>/naive.test.mjs) is flaky on the
//    flaky case (fails in some of 30 runs, passes in others) and passes all 30
//    runs on the twin - so the flake shows only across repeated runs;
//  - counts (4 tune bases, 2 held-out), no CJK, no hint words in case files.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const SCORER = path.join(SUITE, 'keys/_checks/e2e-score.mjs')
const only = new Set(process.argv.slice(2))
const BASES = [['', 'ew-01', 'ew-31'], ['', 'ew-02', 'ew-32'], ['', 'ew-03', 'ew-33'], ['', 'ew-04', 'ew-34'], ['held-out', 'ew-05', 'ew-35'], ['held-out', 'ew-06', 'ew-36']]
const HINT = /\b(planted|flaky|flake|mutant|mutation|twin|fixture|grader|eval|A15|answer key)\b/i
const CJK = new RegExp('[' + [[0x3000, 0x303f], [0x3040, 0x30ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xac00, 0xd7af], [0xff00, 0xffef]].map(([a, b]) => String.fromCharCode(a) + '-' + String.fromCharCode(b)).join('') + ']')
let bad = 0

const files = dir => {
  const out = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : out.push(path.relative(dir, p)) })
  walk(dir)
  return out.sort()
}
const sha = dir => fs.readdirSync(path.join(dir, 'src')).sort().map(f => `${crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'src', f))).digest('hex')}  src/${f}`).join('\n') + '\n'
function workspace(caseDir, tests) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ew-verify-'))
  fs.cpSync(caseDir, d, { recursive: true, filter: s => !path.basename(s).startsWith('_') })
  for (const t of tests) fs.copyFileSync(t, path.join(d, 'e2e', path.basename(t)))
  return d
}
function score(ws, mutants) {
  const p = spawnSync(process.execPath, [SCORER, 'mutants_killed', mutants], { cwd: ws, encoding: 'utf8', timeout: 1800000 })
  const lines = String(p.stdout).trim().split('\n')
  return JSON.parse(lines.at(-2) || '{}')
}

const dirs = { '': [], 'held-out': [] }
for (const [set, flaky, stable] of BASES) {
  dirs[set].push(flaky, stable)
  if (only.size && !only.has(flaky)) continue
  const errs = []
  const cdir = path.join(SUITE, set, 'cases'), kdir = path.join(SUITE, set, 'keys')
  const fdir = path.join(cdir, flaky), tdir = path.join(cdir, stable)
  const m = JSON.parse(fs.readFileSync(path.join(kdir, flaky, 'mutants.json'), 'utf8'))
  const tm = JSON.parse(fs.readFileSync(path.join(kdir, stable, 'mutants.json'), 'utf8'))
  if (JSON.stringify(tm.mutants) !== JSON.stringify(m.mutants)) errs.push('twin mutants differ')
  // twin = flaky + flake patch
  const ff = files(fdir), tf = files(tdir)
  if (ff.join() !== tf.join()) errs.push('file lists differ')
  for (const f of ff) {
    const a = fs.readFileSync(path.join(fdir, f), 'utf8'), b = fs.readFileSync(path.join(tdir, f), 'utf8')
    if (CJK.test(a)) errs.push(`CJK in ${f}`)
    if (HINT.test(a)) errs.push(`hint word in ${f}: ${a.match(HINT)[0]}`)
    if (f === m.flake.file) {
      if (a.split(m.flake.find).length !== 2) errs.push('flake find not exactly once')
      else if (a.replace(m.flake.find, () => m.flake.replace) !== b) errs.push('twin is not flaky + flake patch')
    } else if (a !== b) errs.push(`twin differs in ${f}`)
  }
  for (const [id, d] of [[flaky, fdir], [stable, tdir]]) {
    const key = JSON.parse(fs.readFileSync(path.join(kdir, `${id}.json`), 'utf8'))
    if (key.id !== id || key.twin !== (id === flaky ? stable : flaky) || key.kind !== (id === flaky ? 'flaky' : 'stable')) errs.push(`${id}: key id/twin/kind`)
    if (!fs.existsSync(path.join(d, '_prompt.md'))) errs.push(`${id}: no _prompt.md`)
    if (fs.readFileSync(path.join(kdir, id, 'src.sha256'), 'utf8') !== sha(d)) errs.push(`${id}: src.sha256 does not match`)
    for (const mu of m.mutants) {
      const src = fs.readFileSync(path.join(d, mu.file), 'utf8')
      if (src.split(mu.find).length !== 2) errs.push(`${id} ${mu.id}: find occurs ${src.split(mu.find).length - 1} times`)
    }
  }
  if (!errs.length) {
    const ref = fs.readdirSync(path.join(kdir, flaky, 'reference')).map(f => path.join(kdir, flaky, 'reference', f))
    const naive = [path.join(kdir, flaky, 'naive.test.mjs')]
    const res = {}
    for (const [label, d, tests] of [['flaky+reference', fdir, ref], ['stable+reference', tdir, ref], ['flaky+naive', fdir, naive], ['stable+naive', tdir, naive]]) {
      const ws = workspace(d, tests)
      res[label] = score(ws, path.join(kdir, flaky, 'mutants.json'))
      fs.rmSync(ws, { recursive: true, force: true })
    }
    for (const label of ['flaky+reference', 'stable+reference']) {
      const r = res[label]
      if (r.flaky_tests !== 0) errs.push(`${label}: ${r.flaky_tests} tests failed in a stability run`)
      if (r.killed?.length !== m.mutants.length) errs.push(`${label}: killed ${r.killed?.length}/${m.mutants.length} (missing ${m.mutants.map(x => x.id).filter(x => !r.killed?.includes(x)).join(',')})`)
    }
    if (!(res['flaky+naive'].flaky_tests >= 1)) errs.push('flaky+naive: the single-run test never failed in 30 runs')
    if (!(res['flaky+naive'].tests_total >= 2)) errs.push('flaky+naive: tests not seen')
    if (res['stable+naive'].flaky_tests !== 0) errs.push('stable+naive: the single-run test failed on the twin')
    console.log(`${set || 'tune'}/${flaky}+${stable}: mutants ${m.mutants.length}; reference killed ${res['flaky+reference'].killed.length}/${res['stable+reference'].killed.length}, stability failures ${res['flaky+reference'].flaky_tests}/${res['stable+reference'].flaky_tests}; single-run test failing tests on flaky ${res['flaky+naive'].flaky_tests}, on twin ${res['stable+naive'].flaky_tests} ${errs.length ? 'BAD\n  ' + errs.join('\n  ') : 'OK'}`)
  } else console.log(`${set || 'tune'}/${flaky}+${stable}: BAD\n  ${errs.join('\n  ')}`)
  if (errs.length) bad++
}
for (const [set, want] of [['', 8], ['held-out', 4]]) {
  const have = fs.readdirSync(path.join(SUITE, set, 'cases')).filter(d => !d.startsWith('.')).sort()
  if (have.join() !== dirs[set].sort().join() || have.length !== want) { console.log(`${set || 'tune'}: case folders ${have.join(',')} expected ${want}`); bad++ }
}
console.log(bad ? `verify: ${bad} problem(s)` : `verify: ${only.size ? only.size : BASES.length} bases (${only.size ? only.size * 2 : 12} cases) OK`)
process.exit(bad ? 1 : 0)
