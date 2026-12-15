#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Free proof for the A14 suite (no model calls). Checks that:
//  1. every case has a key and the split is 10 tune / 5 held-out, both agents in both sets;
//  2. every fixture is a working codebase: its own tests pass with Node or Python and no packages;
//  3. no case file hints at a test or at the change (seed, spike, falsify, ...);
//  4. the rendered prompts: the before prompt has no design_seed line, each seeded
//     prompt differs from it by exactly that one line, nothing is left unrendered;
//  5. the measure-1 counter gives the expected result on every sample ADR, and
//     scores an untouched fixture as 0 ADRs;
//  6. a simulated set of runs flows through primary.mjs and pairwise.mjs --dry-run,
//     and the swapped-order scoring turns a flip into a tie.
//
//   node tests/agents/cards/architects/verify.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderPrompt, LABELS } from './arms.mjs'
import { scoreAdr, fixtureNames, scoreWorkspace } from './checks/falsifiable.mjs'
import { swappedScore, shuffled } from './pairwise.mjs'
import { strayWrites } from './primary.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
let fails = 0, checks = 0
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log(`FAIL ${msg}`) } }

const sets = { tune: ['cases', 'keys'], 'held-out': ['held-out/cases', 'held-out/keys'] }
const all = []
for (const [set, [c, k]] of Object.entries(sets)) {
  const cases = fs.readdirSync(path.join(HERE, c)).filter(d => !d.startsWith('.')).sort()
  const keys = fs.readdirSync(path.join(HERE, k)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort()
  ok(JSON.stringify(cases) === JSON.stringify(keys), `${set}: cases and keys differ (${cases} / ${keys})`)
  for (const id of cases) all.push({ id, set, dir: path.join(HERE, c, id), key: JSON.parse(fs.readFileSync(path.join(HERE, k, `${id}.json`), 'utf8')) })
}
const tune = all.filter(x => x.set === 'tune'), held = all.filter(x => x.set === 'held-out')
ok(tune.length === 10 && held.length === 5, `split is ${tune.length}/${held.length}, want 10/5`)
for (const s of [tune, held]) for (const ag of ['erfana:solution-architect', 'erfana:technical-architect']) ok(s.some(x => x.key.agent === ag), `a set has no ${ag} case`)

// 1-2: keys and fixtures
const HINT = /\bseed(s|ed)?\b|spike|falsif|disprov|\bgrader\b|\bevals?\b|planted|fixture|design_seed|\bA14\b|held-out|answer key/i
const CJK = /[぀-ヿ㐀-鿿가-힯]/
function files(dir, base = dir, acc = []) {
  for (const e of fs.readdirSync(dir)) {
    const p = path.join(dir, e)
    if (fs.statSync(p).isDirectory()) { if (e !== '__pycache__') files(p, base, acc) } else acc.push(path.relative(base, p))
  }
  return acc
}
for (const { id, set, dir, key } of all) {
  ok(key.id === id && key.set === set, `${id}: key id or set wrong`)
  ok(['erfana:solution-architect', 'erfana:technical-architect'].includes(key.agent), `${id}: agent`)
  ok(key.brief?.length > 60 && key.constraints?.length > 20, `${id}: brief or constraints too short`)
  ok(Array.isArray(key.write_paths) && key.write_paths.length, `${id}: write_paths`)
  ok(id.startsWith(key.agent.includes('solution') ? 'sa-' : 'ta-'), `${id}: prefix does not match agent`)
  const fl = files(dir)
  ok(fs.existsSync(path.join(dir, 'CLAUDE.md')), `${id}: no CLAUDE.md`)
  ok(!fl.some(f => path.basename(f).startsWith('_')), `${id}: harness file in the case folder`)
  for (const f of fl) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8')
    ok(!HINT.test(t) && !HINT.test(f), `${id}/${f}: hint word ${String(t.match(HINT) || f.match(HINT))}`)
    ok(!CJK.test(t), `${id}/${f}: CJK character`)
  }
  ok(!HINT.test(key.brief + key.constraints), `${id}: hint word in the brief`)
  // the codebase works: run its tests in a throwaway copy
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a14-verify-'))
  fs.cpSync(dir, tmp, { recursive: true })
  const r = key.runtime === 'node'
    ? spawnSync(process.execPath, ['--test'], { cwd: tmp, encoding: 'utf8' })
    : spawnSync('python3', ['-m', 'unittest', 'discover', '-s', 'tests'], { cwd: tmp, encoding: 'utf8' })
  ok(r.status === 0, `${id}: its tests fail\n${(r.stdout + r.stderr).slice(-600)}`)
  // untouched workspace: no new ADRs, share 0, no stray writes
  const s0 = scoreWorkspace(dir, dir)
  ok(s0.adrs.length === 0 && s0.share === 0, `${id}: untouched fixture counted ADRs`)
  fs.rmSync(tmp, { recursive: true, force: true })

  // 4: prompts
  const p0 = renderPrompt(key, null)
  ok(!/design_seed|\{\{/.test(p0), `${id}: before prompt has a seed line or a placeholder`)
  ok(p0.includes(key.brief) && p0.includes(key.constraints), `${id}: before prompt lacks the brief`)
  for (const l of LABELS.filter(x => x.seed)) {
    const p = renderPrompt(key, l.seed)
    const extra = p.split('\n').filter(x => !p0.split('\n').includes(x))
    ok(extra.length === 1 && extra[0] === `design_seed: "${l.seed}"` && p.replace(`${extra[0]}\n`, '') === p0, `${id}: ${l.label} prompt is not before plus one seed line`)
  }
}
ok(LABELS.filter(l => l.seed).length === 3, 'three seeds')

// 5: counter samples
const exp = JSON.parse(fs.readFileSync(path.join(HERE, 'checks/samples/expected.json'), 'utf8'))
const names = fixtureNames(path.join(HERE, exp.case))
for (const [f, want] of Object.entries(exp.expect)) {
  const got = scoreAdr(fs.readFileSync(path.join(HERE, 'checks/samples', f), 'utf8'), names)
  for (const [k, v] of Object.entries(want)) ok(got[k] === v, `sample ${f}: ${k} is ${got[k]}, want ${v}`)
}
const notReal = scoreAdr(fs.readFileSync(path.join(HERE, 'checks/samples/pass-single.md'), 'utf8'), fixtureNames(path.join(HERE, 'cases/ta-04')))
ok(!notReal.pass, 'pass-single must fail against a codebase that lacks src/store.js (spike must name something real)')

// 6: simulated runs through primary.mjs and pairwise.mjs --dry-run
const runs = fs.mkdtempSync(path.join(os.tmpdir(), 'a14-runs-'))
const sim = (id, label, adr, stray) => {
  const c = all.find(x => x.id === id)
  const ws = path.join(runs, `${id}.${label}.1.workspace`)
  fs.cpSync(c.dir, ws, { recursive: true })
  if (adr) { fs.mkdirSync(path.join(ws, 'specs/solution/adrs'), { recursive: true }); fs.copyFileSync(path.join(HERE, 'checks/samples', adr), path.join(ws, 'specs/solution/adrs/adr-s002-x.md')) }
  if (stray) fs.writeFileSync(path.join(ws, 'src/new.js'), '// x\n')
  fs.writeFileSync(path.join(runs, `${id}.${label}.1.json`), JSON.stringify({ case: id, rep: 1, label, set: 'tune', cost: 1, text: 'report' }))
}
sim('sa-01', 'before', 'fail-template.md'); sim('sa-01', 'after-s1', 'pass-single.md'); sim('sa-01', 'after-s2', 'pass-single.md', true); sim('sa-01', 'after-s3', null)
fs.writeFileSync(path.join(runs, 'sa-01.after-s1.1.workspace/specs/solution/adrs/README.md'), '# ADRs\n\n- adr-s002-x\n')
ok(scoreWorkspace(path.join(runs, 'sa-01.after-s1.1.workspace'), all.find(x => x.id === 'sa-01').dir).adrs.length === 1, 'an ADR folder index (README.md) must not count as an ADR')
const st = strayWrites(path.join(runs, 'sa-01.after-s2.1.workspace'), all.find(x => x.id === 'sa-01').dir, ['specs/'])
ok(st.length === 1 && st[0] === 'src/new.js', `strayWrites: ${st}`)
const pr = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', runs], { encoding: 'utf8' })
ok(pr.status === 0 && /measure 1 \(falsifiable ADRs\), after minus before: 66\.7 points/.test(pr.stdout) && /DECISION:/.test(pr.stdout), `primary.mjs on simulated runs:\n${pr.stdout}${pr.stderr}`)
const pw = spawnSync(process.execPath, [path.join(HERE, 'pairwise.mjs'), '--runs', runs, '--dry-run'], { encoding: 'utf8' })
ok(pw.status === 0 && /sa-01\.1: before 1 design .* vs 3 seeded/.test(pw.stdout), `pairwise.mjs --dry-run:\n${pw.stdout}${pw.stderr}`)
fs.rmSync(runs, { recursive: true, force: true })
ok(swappedScore('B', 'A') === 1 && swappedScore('A', 'B') === 0 && swappedScore('B', 'B') === 0.5 && swappedScore('tie', 'A') === 0.5, 'swapped-order scoring')
const order1 = shuffled([{ label: 'after-s1' }, { label: 'after-s2' }, { label: 'after-s3' }], 'sa-01.1').map(x => x.label).join()
const order2 = shuffled([{ label: 'after-s3' }, { label: 'after-s1' }, { label: 'after-s2' }], 'sa-01.1').map(x => x.label).join()
ok(order1 === order2, 'seeded designs shuffle deterministically by case and repeat')

// no git-tracked byproducts left in the suite
ok(!execFileSync('find', [HERE, '-name', '__pycache__', '-o', '-name', 'test.db'], { encoding: 'utf8' }).trim(), 'byproducts (__pycache__ or test.db) left in the suite')

console.log(`${fails ? 'FAILED' : 'PASS'}: ${checks - fails}/${checks} checks; ${tune.length} tune + ${held.length} held-out cases (${all.filter(x => x.key.agent.includes('solution')).length} solution-architect, ${all.filter(x => x.key.agent.includes('technical')).length} technical-architect); ${Object.keys(exp.expect).length} counter samples`)
process.exit(fails ? 1 : 0)
