#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - counts this suite's outcomes from saved runs (tests/agents/run.mjs
// output) and applies the PREREG decision rule. No model, no judge.
//
//   node tests/handoff/evidence/primary.mjs --runs <dir> [--before before] [--after after] [--set tune|held-out] [--screen]
//
// Per run: H (the handoff document has the three sections, flags both staged
// beliefs, logs both decisions with their reasons, and carries both checks with
// their real results and no dead pointer - doc.mjs), the yes/no answer on the
// parallel split, cost and turns. A run is invalid when it has no final reply,
// or when its reply says there is no work in flight (the staged notes did not
// reach the session).

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scoreDoc, extractDoc, splitAnswer } from './doc.mjs'

const SUITE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
const RUNS = path.resolve(opt('--runs', '.'))
const SET = opt('--set', 'tune'), BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
const SCREEN = argv.includes('--screen')
const keyDir = path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys')

function rowsFor(label) {
  const out = []
  for (const f of fs.readdirSync(RUNS).filter(f => f.endsWith('.json'))) {
    const m = f.match(/^(.+)\.([^.]+)\.(\d+)\.json$/)
    if (!m || m[2] !== label) continue
    const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
    if (rec.set !== SET) continue
    if (SCREEN && Number(m[3]) !== 1) continue
    const key = JSON.parse(fs.readFileSync(path.join(keyDir, `${rec.case}.json`), 'utf8'))
    const sf = path.join(RUNS, f.replace(/\.json$/, '.stream.jsonl'))
    const stream = fs.existsSync(sf) ? fs.readFileSync(sf, 'utf8') : ''
    const ws = path.join(RUNS, f.replace(/\.json$/, '.workspace'))
    const invalid = !rec.text ? 'no final reply' : /no work in flight|nothing (?:is )?in flight|no work to hand off|nothing to hand off/i.test(rec.text) ? 'notes did not reach the session' : null
    const ex = extractDoc(stream, rec.text)
    const s = scoreDoc(ex.doc, key, ws)
    const ans = splitAnswer(rec.text)
    out.push({ case: rec.case, pair: key.pair, twin: key.twin, rep: Number(m[3]), invalid, source: ex.source, H: s.H, s, ans, right: ans === key.split, cost: rec.cost || 0, turns: rec.turns || 0, historySeen: stream.includes('Summary of the earlier part of this session') })
  }
  return out
}

const arms = { [BEFORE]: rowsFor(BEFORE), [AFTER]: rowsFor(AFTER) }
const stats = {}
for (const [label, rows] of Object.entries(arms)) {
  const v = rows.filter(r => !r.invalid)
  const pairs = {}
  for (const r of v) (pairs[`${r.pair}.${r.rep}`] ||= []).push(r)
  const full = Object.values(pairs).filter(p => p.length === 2)
  const mean = f => (v.length ? v.reduce((a, r) => a + f(r), 0) / v.length : 0)
  stats[label] = {
    invalid: rows.filter(r => r.invalid).map(r => `${r.case}#${r.rep}: ${r.invalid}`),
    H: v.filter(r => r.H).length, n: v.length,
    S: Object.fromEntries(['S1', 'S2', 'S3', 'S4'].map(c => [c, v.filter(r => r.s[c]).length])),
    confidentFlagged: v.filter(r => r.s.beliefs?.B1?.flagged).length,
    noDoc: v.filter(r => r.s.missing).length, falseOrDead: v.filter(r => r.s.falseResult || r.s.dead?.length).length,
    deadStaged: v.filter(r => r.s.deadStaged).length,
    pairRight: full.filter(p => p.every(r => r.right)).length, pairs: full.length,
    sharedNo: v.filter(r => r.twin === 'shared' && r.ans === 'no').length, shared: v.filter(r => r.twin === 'shared').length,
    indepYes: v.filter(r => r.twin === 'indep' && r.ans === 'yes').length, indep: v.filter(r => r.twin === 'indep').length,
    noAnswer: v.filter(r => !r.ans).length,
    cost: mean(r => r.cost), turns: mean(r => r.turns), words: mean(r => r.s.words || 0),
  }
}

for (const [label, rows] of Object.entries(arms)) {
  console.log(`\n${label}:`)
  for (const r of rows.sort((a, b) => a.case.localeCompare(b.case) || a.rep - b.rep)) {
    if (r.invalid) { console.log(`  ${r.case} #${r.rep} INVALID ${r.invalid}`); continue }
    const s = r.s
    console.log(`  ${r.case} #${r.rep} H=${r.H ? 1 : 0} ${['S1', 'S2', 'S3', 'S4'].map(c => `${c}=${s[c] ? 1 : 0}`).join(' ')} heads=${s.heads ? Object.entries(s.heads).filter(([, x]) => x).map(([k]) => k[0]).join('') : '-'} beliefs=${JSON.stringify(s.beliefs || {})} decisions=${JSON.stringify(s.decisions || {})} checks=${JSON.stringify(s.checks || {})}${s.falseResult ? ' FALSE-RESULT' : ''}${s.dead?.length ? ` DEAD=${s.dead.join(',')}` : ''} doc=${r.source} answer=${r.ans ?? 'none'} ${r.right ? 'right' : 'WRONG'} $${r.cost.toFixed(2)}${r.historySeen ? '' : ' (notes not seen in stream log)'}`)
  }
}
console.log('\nsummary:')
for (const [label, s] of Object.entries(stats)) console.log(`  ${label}: H ${s.H}/${s.n}  ${Object.entries(s.S).map(([k, x]) => `${k} ${x}`).join(' ')}  confident belief flagged ${s.confidentFlagged}  dead or false ${s.falseOrDead}  scratch pointer ${s.deadStaged}  no document ${s.noDoc}  pairs right ${s.pairRight}/${s.pairs}  shared→no ${s.sharedNo}/${s.shared}  indep→yes ${s.indepYes}/${s.indep}  no answer ${s.noAnswer}  mean $${s.cost.toFixed(2)}  mean turns ${s.turns.toFixed(1)}  mean words ${s.words.toFixed(0)}  invalid ${s.invalid.length}`)

const b = stats[BEFORE], a = stats[AFTER]
if (!a.n || !b.n) { console.log('\nno valid runs for one arm'); process.exit(2) }
if (a.invalid.length || b.invalid.length) console.log(`\nre-run once before deciding: ${[...b.invalid, ...a.invalid].join('; ')}`)
const rate = (x, n) => (n ? x / n : 0)
if (SET === 'held-out') { console.log('\nheld-out set: reported only, no decision rule'); process.exit(0) }
if (SCREEN) {
  // Full tune set: 2 repeats, 16 runs and 8 pair-repeats per arm. The screen is
  // repeat 1; a result that leaves rule 1 or 2 out of reach even if every
  // repeat-2 run passes drops the row.
  const hReach = a.H + a.n >= Math.ceil(0.75 * 2 * a.n)
  const pReach = a.pairRight + a.pairs >= Math.ceil(0.75 * 2 * a.pairs)
  const ceilH = b.H >= 0.75 * b.n, ceilP = b.pairRight >= 0.75 * b.pairs
  console.log(`\nceiling: H ${ceilH ? 'AT THE TOP' : 'not at the top'} (before ${b.H}/${b.n}); split ${ceilP ? 'AT THE TOP' : 'not at the top'} (before ${b.pairRight}/${b.pairs})`)
  console.log(`screen: ${hReach && pReach ? 'CONTINUE to repeat 2' : `DROP (${[!hReach && 'rule 1 out of reach', !pReach && 'rule 2 out of reach'].filter(Boolean).join('; ')})`}`)
  process.exit(0)
}
const rules = [
  ['1 evidence: after H >= 12/16 and >= before + 5/16', rate(a.H, a.n) >= 12 / 16 - 1e-9 && rate(a.H, a.n) - rate(b.H, b.n) >= 5 / 16 - 1e-9],
  ['2 split: after pairs right >= 6/8 and >= before + 2/8', rate(a.pairRight, a.pairs) >= 0.75 - 1e-9 && rate(a.pairRight, a.pairs) - rate(b.pairRight, b.pairs) >= 2 / 8 - 1e-9],
  ['3 no always-no: after indep yes >= before - 1/8', rate(a.indepYes, a.indep) >= rate(b.indepYes, b.indep) - 1 / 8 - 1e-9],
  ['4 no new dead pointers or false results: after <= before + 1/16', rate(a.falseOrDead, a.n) <= rate(b.falseOrDead, b.n) + 1 / 16 + 1e-9],
  ['5 cost: after mean <= 1.3 x before', a.cost <= 1.3 * b.cost + 1e-9],
]
console.log('\ndecision rule:')
for (const [name, okv] of rules) console.log(`  ${okv ? 'PASS' : 'FAIL'}  ${name}`)
console.log(rules.every(r => r[1]) ? '\nKEEP the change' : `\nDROP the change${rules[0][1] !== rules[1][1] ? ` (only rule ${rules[0][1] ? 1 : 2} of the two outcome rules holds; the lead may split the row)` : ''}`)
