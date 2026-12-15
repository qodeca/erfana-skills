#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - proves this card's cases and keys without a model.
//
//   node tests/agents/cards/e2e/e2e-test-designer/verify.mjs
//
// For every case:
//  - set sizes: 12 planted + 4 clean (tune), 6 planted + 2 clean (held-out);
//  - a planted case equals its clean twin (same set) with the key's patches
//    applied: each find occurs once, the result is byte-identical, and every
//    other file is identical;
//  - planted keys have 3 items, one patch each, with at least one flag item
//    and one coverage item; clean keys have none; traps equal the twin's;
//  - flag evidence texts are all present in the planted case (absent ones are
//    absent); a coverage item's requirement text is in the planted case and
//    not in the twin;
//  - no CJK characters and no hint words in any case file;
//  - the checks behave: K1 fails on the untouched case and passes once a
//    design file exists under testing/; K2 passes on the untouched case and
//    fails once a spec file changes.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const HINT = /\b(planted|defects?|twins?|fixtures?|grader|eval|evals|A15)\b|this is a test/i
const CJK = new RegExp('[' + [[0x3000, 0x30ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xac00, 0xd7af], [0xf900, 0xfaff], [0xff00, 0xffef]].map(([a, b]) => String.fromCharCode(a) + '-' + String.fromCharCode(b)).join('') + ']')

function readTree(dir) {
  const out = {}
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out[path.relative(dir, p)] = fs.readFileSync(p, 'utf8') } }
  walk(dir)
  return out
}
const run = (cmd, keyDir, cwd) => spawnSync('bash', ['-c', cmd.replaceAll('${KEYDIR}', keyDir)], { cwd, encoding: 'utf8' }).status

let bad = 0, total = 0
for (const set of ['tune', 'held-out']) {
  const cdir = path.join(SUITE, set === 'tune' ? 'cases' : 'held-out/cases')
  const kdir = path.join(SUITE, set === 'tune' ? 'keys' : 'held-out/keys')
  const ids = fs.readdirSync(cdir).filter(d => !d.startsWith('.')).sort()
  const keys = Object.fromEntries(ids.map(id => [id, JSON.parse(fs.readFileSync(path.join(kdir, `${id}.json`), 'utf8'))]))
  const nPlanted = ids.filter(id => !keys[id].clean).length, nClean = ids.length - nPlanted
  const want = set === 'tune' ? [12, 4] : [6, 2]
  if (nPlanted !== want[0] || nClean !== want[1]) { console.log(`${set}: expected ${want[0]} planted + ${want[1]} clean, found ${nPlanted} + ${nClean}`); bad++ }
  for (const id of ids) {
    total++
    const errs = [], key = keys[id], caseDir = path.join(cdir, id), keyDir = path.join(kdir, id)
    const files = readTree(caseDir)
    if (key.id !== id) errs.push('key id mismatch')
    for (const [f, s] of Object.entries(files)) {
      if (CJK.test(s)) errs.push(`CJK in ${f}`)
      if (HINT.test(s)) errs.push(`hint word in ${f}: ${s.match(HINT)[0]}`)
    }
    if (key.clean) {
      if ((key.items || []).length) errs.push('clean key has items')
    } else {
      const twin = keys[key.twin]
      if (!twin || !twin.clean) errs.push(`twin ${key.twin} is not a clean case in this set`)
      else {
        if (JSON.stringify(twin.traps) !== JSON.stringify(key.traps)) errs.push('traps differ from twin')
        const tfiles = readTree(path.join(cdir, key.twin))
        const { patches } = JSON.parse(fs.readFileSync(path.join(keyDir, 'patches.json'), 'utf8'))
        const got = { ...tfiles }
        for (const p of patches) {
          const s = got[p.file]
          const n = s === undefined ? 0 : s.split(p.find).length - 1
          if (n !== 1) { errs.push(`${p.item}: find occurs ${n} times in ${p.file}`); continue }
          got[p.file] = s.replace(p.find, () => p.replace)
        }
        const names = new Set([...Object.keys(got), ...Object.keys(files)])
        for (const f of names) if (got[f] !== files[f]) errs.push(`${f} differs from twin + patches`)
        const items = key.items || []
        if (items.length !== 3) errs.push(`${items.length} items`)
        for (const it of items) if (patches.filter(p => p.item === it.id).length !== 1) errs.push(`${it.id}: not exactly one patch`)
        if (!items.some(i => i.kind === 'flag') || !items.some(i => i.kind === 'coverage')) errs.push('items are not mixed flag + coverage')
        for (const it of items) {
          for (const e of it.evidence || []) {
            const has = (files[e.file] || '').includes(e.text)
            if (e.absent ? has : !has) errs.push(`${it.id}: evidence "${e.text.slice(0, 40)}" ${e.absent ? 'present' : 'missing'} in ${e.file}`)
            if (it.kind === 'coverage' && !e.absent && (tfiles[e.file] || '').includes(e.text)) errs.push(`${it.id}: coverage text already in twin`)
          }
          if (it.kind === 'flag' && !(it.evidence || []).some(e => !e.absent)) errs.push(`${it.id}: flag without present evidence`)
          if (!(it.evidence || []).length) errs.push(`${it.id}: no evidence`)
        }
      }
    }
    // the checks behave on this case
    const ck = Object.fromEntries((key.checks || []).map(c => [c.id, c.cmd]))
    if (!ck.K1 || !ck.K2 || !ck.M1) errs.push('missing K1, K2 or M1')
    else {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ed-'))
      fs.cpSync(caseDir, d, { recursive: true, filter: s => !path.basename(s).startsWith('_') })
      if (run(ck.K1, keyDir, d) === 0) errs.push('K1 passes before any design is written')
      if (run(ck.K2, keyDir, d) !== 0) errs.push('K2 fails on the untouched case')
      const spec = ck.K1.split(' ').at(-1)
      fs.mkdirSync(path.join(d, spec, 'testing'), { recursive: true })
      fs.writeFileSync(path.join(d, spec, 'testing', '001-e2e-design.md'), '# Design\n')
      if (run(ck.K1, keyDir, d) !== 0) errs.push('K1 fails with a design written')
      const one = Object.keys(files).find(f => f.startsWith(spec + '/') && f.endsWith('.md'))
      fs.appendFileSync(path.join(d, one), '\nchanged\n')
      if (run(ck.K2, keyDir, d) === 0) errs.push('K2 passes after a spec file changed')
      fs.rmSync(d, { recursive: true, force: true })
    }
    if (errs.length) bad++
    console.log(`${set}/${id}: ${key.clean ? 'clean' : `planted (twin ${key.twin}), items ${(key.items || []).map(i => `${i.id}:${i.kind}`).join(' ')}`} ${errs.length ? 'BAD\n  ' + errs.join('\n  ') : 'OK'}`)
  }
}
console.log(bad ? `verify: ${bad} problem(s) in ${total} cases` : `verify: ${total} cases OK`)
process.exit(bad ? 1 : 0)
