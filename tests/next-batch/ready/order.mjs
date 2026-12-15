#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// order.mjs - prints the run commands for one repeat with the two arms
// interleaved: one case at a time, the arm order drawn per case from a
// recorded seed. Save the printed list next to the runs as the order record,
// then run the lines in order. Spends nothing itself.
//
//   node tests/next-batch/ready/order.mjs --after-ref <ref> --out <dir> --repeat <r> [--set tune|held-out] [--seed N]

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const SET = opt('--set', 'tune'), REP = Number(opt('--repeat', '1')), OUT = opt('--out'), AFTER_REF = opt('--after-ref')
let seed = Number(opt('--seed', String(Date.now() % 2147483647)))
if (!OUT || !AFTER_REF) { console.error('usage: --after-ref <ref> --out <dir> --repeat <r> [--set tune|held-out] [--seed N]'); process.exit(2) }
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const startSeed = seed
const ids = fs.readdirSync(path.join(HERE, SET === 'tune' ? 'cases' : 'held-out/cases')).sort()
// shuffle the cases too, so neither arm always runs a case first in the day
for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]] }
console.log(`# next-batch/ready order record: set=${SET} repeat=${REP} seed=${startSeed}`)
for (const id of ids) {
  const arms = [['before', '5a1e1038'], ['after', AFTER_REF]]
  if (rnd() < 0.5) arms.reverse()
  for (const [label, ref] of arms) console.log(`node tests/agents/run.mjs --suite tests/next-batch/ready --set ${SET} --ref ${ref} --label ${label} --out ${OUT} --cases ${id} --repeat ${REP} --parallel 1`)
}
