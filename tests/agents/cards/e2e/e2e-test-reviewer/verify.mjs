#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - proves this card's cases and keys without a model (Node standard library only).
//
//   node verify.mjs [<suite dir>]
//
// For every planted case: its files equal its clean twin's files with keys/<id>/patches.json applied
// in order (each find occurs exactly once, before and while applying; every other file identical),
// one patch per key item, 3 items, item "where" is the patched file and the line where the new text
// starts, twin in the same set, traps equal the twin's. Clean keys have no items. Counts: tune 12
// planted + 4 clean, held-out 6 planted + 2 clean. No CJK, no hint words in any case file.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SUITE = path.resolve(process.argv[2] || path.dirname(fileURLToPath(import.meta.url)))
const HINT = [/\bplanted\b/i, /\bdefects?\b/i, /\btwins?\b/i, /\bfixtures?\b/i, /\bgrader\b/i, /\bevals?\b/i, /this is a test/i, /\bA15\b/]
const CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uff00-\uffef]/

function tree(dir, base = dir, acc = {}) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) tree(p, base, acc); else acc[path.relative(base, p)] = fs.readFileSync(p, 'utf8')
  }
  return acc
}
const count = (s, f) => s.split(f).length - 1
let bad = 0, n = 0
const want = { '': [12, 4], 'held-out': [6, 2] }

for (const set of ['', 'held-out']) {
  const cdir = path.join(SUITE, set, 'cases'), kdir = path.join(SUITE, set, 'keys')
  const ids = fs.readdirSync(cdir).filter(d => !d.startsWith('.')).sort()
  let planted = 0, clean = 0
  for (const id of ids) {
    n++
    const errs = []
    const files = tree(path.join(cdir, id))
    const key = JSON.parse(fs.readFileSync(path.join(kdir, `${id}.json`), 'utf8'))
    if (key.id !== id) errs.push('key id mismatch')
    for (const [rel, s] of Object.entries(files)) {
      if (CJK.test(s)) errs.push(`CJK in ${rel}`)
      for (const h of HINT) if (h.test(s) || h.test(rel)) errs.push(`hint ${h} in ${rel}`)
    }
    if (!files['_prompt.md']) errs.push('no _prompt.md')
    if (key.clean) {
      clean++
      if ((key.items || []).length) errs.push('clean key has items')
      if (fs.existsSync(path.join(kdir, id, 'patches.json'))) errs.push('clean case has patches')
    } else {
      planted++
      const pj = JSON.parse(fs.readFileSync(path.join(kdir, id, 'patches.json'), 'utf8'))
      if (pj.twin !== key.twin) errs.push('twin differs between key and patches')
      if (!fs.existsSync(path.join(cdir, key.twin))) errs.push(`twin ${key.twin} not in the same set`)
      else {
        const twinKey = JSON.parse(fs.readFileSync(path.join(kdir, `${key.twin}.json`), 'utf8'))
        if (!twinKey.clean) errs.push('twin is not clean')
        if (JSON.stringify(twinKey.traps) !== JSON.stringify(key.traps)) errs.push('traps differ from twin')
        const twin = tree(path.join(cdir, key.twin))
        const got = { ...twin }
        for (const p of pj.patches) {
          if (count(twin[p.file] ?? '', p.find) !== 1) errs.push(`${p.item}: find not exactly once in twin ${p.file}`)
          if (count(got[p.file] ?? '', p.find) !== 1) { errs.push(`${p.item}: find not exactly once while applying`); continue }
          got[p.file] = got[p.file].replace(p.find, () => p.replace)
        }
        const names = new Set([...Object.keys(got), ...Object.keys(files)])
        for (const f of names) if (got[f] !== files[f]) errs.push(`file differs from twin + patches: ${f}`)
        const items = key.items || []
        if (items.length !== 3) errs.push(`${items.length} items`)
        const byItem = new Map(pj.patches.map(p => [p.item, p]))
        if (byItem.size !== pj.patches.length || pj.patches.length !== items.length) errs.push('not one patch per item')
        for (const it of items) {
          const p = byItem.get(it.id)
          if (!p) { errs.push(`${it.id}: no patch`); continue }
          if (!it.what || !it.proof) errs.push(`${it.id}: no what or proof`)
          const s = files[p.file] ?? ''
          if (count(s, p.replace) !== 1) { errs.push(`${it.id}: new text not unique in ${p.file}`); continue }
          const line = s.slice(0, s.indexOf(p.replace)).split('\n').length
          if (it.where !== `${p.file}:${line}`) errs.push(`${it.id}: where should be ${p.file}:${line}`)
        }
      }
    }
    if (errs.length) bad++
    console.log(`${set || 'tune'}/${id}: ${key.clean ? 'clean' : `planted (twin ${key.twin})`} ${errs.length ? 'BAD\n  ' + errs.join('\n  ') : 'OK'}`)
  }
  const [wp, wc] = want[set]
  if (planted !== wp || clean !== wc) { bad++; console.log(`${set || 'tune'}: ${planted} planted / ${clean} clean, expected ${wp} / ${wc}`) }
}
console.log(bad ? `verify: FAILED (${bad} problems in ${n} cases)` : `verify: ${n} cases OK`)
process.exit(bad ? 1 : 0)
