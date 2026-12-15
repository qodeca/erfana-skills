#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// order.mjs - prints the interleaved run order for the two arms and records it.
// For each repeat, the cases are shuffled and, for each case, a coin decides
// which arm runs first. The order is written to <out>/order-<set>-rep<N>.txt
// (unless --print-only) and printed as tests/agents/run.mjs commands, one run
// each. No model is called.
//
//   node tests/coordinate/evidence/order.mjs --before-ref <ref> --after-ref <ref> --out <dir>
//        [--set tune|held-out] [--repeat N] [--seed S] [--print-only]

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const set = opt('--set', 'tune'), rep = Number(opt('--repeat', '1')), seed = Number(opt('--seed', String(Date.now() % 1e9)))
const out = opt('--out'), bref = opt('--before-ref'), aref = opt('--after-ref')
if (!out || !bref || !aref) { console.error('usage: --before-ref <ref> --after-ref <ref> --out <dir> [--set tune|held-out] [--repeat N] [--seed S]'); process.exit(2) }

let s = seed >>> 0
const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }
const cases = fs.readdirSync(path.join(SUITE, set === 'tune' ? 'cases' : 'held-out/cases')).filter(d => !d.startsWith('.')).sort()
for (let i = cases.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cases[i], cases[j]] = [cases[j], cases[i]] }
const suite = path.relative(process.cwd(), SUITE) || '.'
const lines = [`# seed ${seed} set ${set} repeat ${rep}`]
for (const c of cases) {
  const arms = rand() < 0.5 ? [['before', bref], ['after', aref]] : [['after', aref], ['before', bref]]
  for (const [label, ref] of arms) lines.push(`node tests/agents/run.mjs --suite ${suite} --ref ${ref} --label ${label} --out ${out} --set ${set} --cases ${c} --repeat ${rep} --parallel 1`)
}
if (!argv.includes('--print-only')) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `order-${set}-rep${rep}.txt`), lines.join('\n') + '\n') }
console.log(lines.join('\n'))
