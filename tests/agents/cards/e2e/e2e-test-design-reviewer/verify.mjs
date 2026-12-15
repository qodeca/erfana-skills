#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - proves this card's cases and keys without a model.
//   node verify.mjs [<suite dir>]
// For every planted case: its files equal its clean twin's files with the
// key's patches applied in order (each find occurs exactly once when it is
// applied; every other file is byte-identical); one patch per key item; 3
// items. Clean keys have no items. Counts: tune 12 planted + 4 clean,
// held-out 6 + 2. Twins sit in the same set and share the traps. No CJK, no
// hint words in any case file.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const suite = path.resolve(process.argv[2] || path.dirname(fileURLToPath(import.meta.url)))
const HINT = /\b(planted|defects?|twins?|fixtures?|grader|eval|evals|A15)\b|this is a test/i
const CJK = new RegExp('[\\u3000-\\u303f\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uac00-\\ud7af\\uff00-\\uffef]')
const files = dir => {
  const out = {}
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out[path.relative(dir, p)] = fs.readFileSync(p, 'utf8') } }
  walk(dir)
  return out
}
let bad = 0, n = 0
const want = { tune: [12, 4], 'held-out': [6, 2] }
for (const set of ['tune', 'held-out']) {
  const root = set === 'tune' ? suite : path.join(suite, 'held-out')
  const ids = fs.readdirSync(path.join(root, 'cases')).filter(d => !d.startsWith('.')).sort()
  let planted = 0, clean = 0
  for (const id of ids) {
    n++
    const errs = []
    const key = JSON.parse(fs.readFileSync(path.join(root, 'keys', `${id}.json`), 'utf8'))
    const fs1 = files(path.join(root, 'cases', id))
    if (key.id !== id) errs.push('key id')
    if (!fs1['_prompt.md']) errs.push('no _prompt.md')
    for (const [f, s] of Object.entries(fs1)) { if (CJK.test(s)) errs.push(`CJK in ${f}`); if (HINT.test(s)) errs.push(`hint word in ${f}: ${s.match(HINT)[0]}`) }
    if (key.clean) {
      clean++
      if ((key.items || []).length) errs.push('clean key has items')
    } else {
      planted++
      const pj = JSON.parse(fs.readFileSync(path.join(root, 'keys', id, 'patches.json'), 'utf8'))
      const twinDir = path.join(root, 'cases', pj.twin)
      if (pj.twin !== key.twin || !fs.existsSync(twinDir)) errs.push(`twin ${pj.twin} not in this set`)
      else {
        const tk = JSON.parse(fs.readFileSync(path.join(root, 'keys', `${pj.twin}.json`), 'utf8'))
        if (!tk.clean) errs.push('twin is not clean')
        if (JSON.stringify(tk.traps) !== JSON.stringify(key.traps)) errs.push('traps differ from twin')
        const exp = files(twinDir)
        for (const p of pj.patches) {
          const s = exp[p.file]
          const c = s === undefined ? -1 : s.split(p.find).length - 1
          if (c !== 1) { errs.push(`${p.item}: find occurs ${c} times in ${p.file}`); continue }
          exp[p.file] = s.replace(p.find, () => p.replace)
        }
        const names = new Set([...Object.keys(exp), ...Object.keys(fs1)])
        for (const f of names) if (exp[f] !== fs1[f]) errs.push(`${f} differs from twin + patches`)
      }
      const items = (key.items || []).map(i => i.id).sort().join()
      if ((key.items || []).length !== 3) errs.push('planted key needs 3 items')
      if (pj.patches.map(p => p.item).sort().join() !== items) errs.push('one patch per key item')
      for (const i of key.items || []) if (!i.what || !i.where || !i.proof) errs.push(`${i.id} incomplete`)
    }
    if (!(key.traps || []).length) errs.push('no trap')
    if (errs.length) bad++
    console.log(`${set}/${id}: ${key.clean ? 'clean' : `planted (twin ${key.twin})`} ${errs.length ? 'BAD\n  ' + errs.join('\n  ') : 'OK'}`)
  }
  if (planted !== want[set][0] || clean !== want[set][1]) { bad++; console.log(`${set}: ${planted} planted + ${clean} clean, want ${want[set].join(' + ')}`) }
}
console.log(bad ? `verify: ${bad} problems` : `verify: ${n} cases OK`)
process.exit(bad ? 1 : 0)
