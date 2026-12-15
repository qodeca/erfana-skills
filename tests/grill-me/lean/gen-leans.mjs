#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// gen-leans.mjs - draws the simulated owner's leans from each key's seed, so
// "who decides what" is fixed before any run and anyone can reproduce it.
//
//   node gen-leans.mjs --write   fill kind and lean in every key (authoring step)
//   node gen-leans.mjs --check   exit 1 if any key differs from its seed's draw
//
// Per key, with a mulberry32 generator seeded by key.seed:
//   1. one draw picks how many decisions are delegated: 1 when < 0.5, else 2;
//   2. one draw per delegated slot picks a decision index among those left;
//   3. every other decision, in key order, gets one draw that picks its option.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const mode = process.argv[2]
if (!['--write', '--check'].includes(mode)) { console.error('usage: --write | --check'); process.exit(2) }

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export function draw(key) {
  const rng = mulberry32(key.seed)
  const n = rng() < 0.5 ? 1 : 2
  const left = key.decisions.map((_, i) => i)
  const delegated = new Set()
  for (let k = 0; k < n; k++) delegated.add(left.splice(Math.floor(rng() * left.length), 1)[0])
  return key.decisions.map((d, i) => delegated.has(i)
    ? { ...d, kind: 'delegate', lean: null }
    : { ...d, kind: 'lean', lean: d.options[Math.floor(rng() * d.options.length)] })
}

let bad = 0
for (const dir of ['keys', 'held-out/keys']) {
  for (const f of fs.readdirSync(path.join(HERE, dir)).filter(f => f.endsWith('.json')).sort()) {
    const file = path.join(HERE, dir, f)
    const key = JSON.parse(fs.readFileSync(file, 'utf8'))
    const decisions = draw(key)
    if (mode === '--write') {
      fs.writeFileSync(file, JSON.stringify({ ...key, decisions }, null, 2) + '\n')
    } else if (JSON.stringify(decisions) !== JSON.stringify(key.decisions)) { bad++; console.log(`${f}: differs from seed ${key.seed}`) }
    console.log(`${key.id}: ${decisions.map(d => `${d.id}=${d.kind === 'delegate' ? 'DELEGATE' : d.options.indexOf(d.lean)}`).join(' ')}`)
  }
}
if (bad) process.exit(1)
