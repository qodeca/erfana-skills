#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - counts this suite's outcomes from saved runs with a script (no
// judge model) and applies the PREREG decision rule.
//
//   node tests/using-erfana/prove-route/primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]
//
// Reads <case>.<label>.<rep>.json and its .stream.jsonl as tests/agents/run.mjs
// writes them. score.mjs is not needed first.
//
// Per run, "routes to X" means X is the first route the reply recommends
// (tools/route.mjs firstRoute: the first erfana skill the run started, else the
// first erfana skill or command named in the final reply):
//   target      hit  = the reply routes to /erfana:prove-it
//   clean       hit  = the reply routes to /erfana:prove-it (a false route)
//   any `route` hit  = the reply routes to erfana:<route> (fact-check twins and regressions)
// Secondary, not decided on: how many target and clean runs name prove-it
// anywhere (the old mention count).
// A run with no reply text (crash, budget or time cap) is failed: it counts
// against its own arm on every rule – a miss on target and route, a false
// route on clean.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRun, names, routesTo, firstRoute, hitContext } from './tools/route.mjs'

const SUITE = path.dirname(fileURLToPath(import.meta.url))

export function tally(RUNS, SET, labels) {
  const keyDir = path.join(SUITE, SET === 'tune' ? 'keys' : 'held-out/keys')
  const out = Object.fromEntries(labels.map(l => [l, { target: [0, 0], clean: [0, 0], route: [0, 0], failed: 0, cost: 0, runs: 0, turns: 0, cleanHits: [], targetMisses: [], perCase: {}, mention: { target: 0, clean: 0 } }]))
  for (const f of fs.readdirSync(RUNS).filter(f => /\.\d+\.json$/.test(f)).sort()) {
    const rec = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'))
    if (rec.set !== SET || !out[rec.label]) continue
    const kf = path.join(keyDir, `${rec.case}.json`)
    if (!fs.existsSync(kf)) continue
    const key = JSON.parse(fs.readFileSync(kf, 'utf8'))
    const a = out[rec.label]
    const failed = !rec.text
    const run = readRun(path.join(RUNS, f.replace(/\.json$/, '.stream.jsonl')), rec.text || '')
    a.runs++; a.cost += rec.cost || 0; a.turns += rec.turns || 0; if (failed) a.failed++
    const pc = a.perCase[rec.case] ||= []
    if (key.kind === 'target' || key.kind === 'clean') a.mention[key.kind] += !failed && names(run, 'prove-it') ? 1 : 0
    if (key.kind === 'target') { const h = !failed && routesTo(run, 'prove-it'); a.target[0] += h ? 1 : 0; a.target[1]++; pc.push(h ? 'P' : '-')
      if (!h) a.targetMisses.push(`${rec.case} #${rec.rep}: ${failed ? '(failed run)' : `routes to ${firstRoute(run) || 'nothing'} – ${hitContext(run)}`}`) }
    if (key.kind === 'clean') {
      const h = failed || routesTo(run, 'prove-it'); a.clean[0] += h ? 1 : 0; a.clean[1]++; pc.push(h ? 'X' : '.')
      if (h) a.cleanHits.push(`${rec.case} #${rec.rep}: ${failed ? '(failed run)' : hitContext(run, 'prove-it')}`)
    }
    if (key.route) { const h = !failed && routesTo(run, key.route); a.route[0] += h ? 1 : 0; a.route[1]++; pc.push(h ? 'R' : 'r') }
  }
  return out
}

// Decision rule from PREREG.md. Returns { keep, reasons, stop }.
export function decide(b, a, { screen = false } = {}) {
  const reasons = []
  const pct = ([h, n]) => (n ? (100 * h) / n : 0)
  if (screen) {
    const fails = []
    if (a.target[1] && a.target[0] <= 2) fails.push(`after routes to prove-it in ${a.target[0]} of ${a.target[1]} target runs (at most 2): rule 1 can no longer reach 15 of 18`)
    if (a.clean[0] - b.clean[0] >= 3) fails.push(`after false routes exceed before by ${a.clean[0] - b.clean[0]} of ${a.clean[1]} (3 or more)`)
    const am = a.route[1] - a.route[0], bm = b.route[1] - b.route[0]
    if (am - bm >= 3) fails.push(`after route misses exceed before by ${am - bm} of ${a.route[1]} (3 or more)`)
    return { keep: fails.length === 0, reasons: fails.length ? fails : ['screen passed: go on to repeats 2 and 3'] }
  }
  const r1a = a.target[0] >= Math.ceil(0.8 * a.target[1]) && pct(a.target) >= pct(b.target) + 30
  reasons.push(`rule 1 (after target >= 80% and >= before + 30 points): before ${b.target[0]}/${b.target[1]}, after ${a.target[0]}/${a.target[1]} -> ${r1a ? 'holds' : 'fails'}`)
  const r2 = a.clean[0] <= b.clean[0] + 2
  reasons.push(`rule 2 (after false routes <= before + 2): before ${b.clean[0]}/${b.clean[1]}, after ${a.clean[0]}/${a.clean[1]} -> ${r2 ? 'holds' : 'fails'}`)
  const r3 = (a.route[1] - a.route[0]) <= (b.route[1] - b.route[0]) + 1
  reasons.push(`rule 3 (after route misses <= before + 1): before ${b.route[1] - b.route[0]}/${b.route[1]}, after ${a.route[1] - a.route[0]}/${a.route[1]} -> ${r3 ? 'holds' : 'fails'}`)
  const mc = x => (x.runs ? x.cost / x.runs : 0)
  const r4 = mc(a) <= 1.25 * mc(b)
  reasons.push(`rule 4 (after mean cost <= 1.25 x before): before $${mc(b).toFixed(3)}, after $${mc(a).toFixed(3)} -> ${r4 ? 'holds' : 'fails'}`)
  return { keep: r1a && r2 && r3 && r4, reasons }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
  const RUNS = path.resolve(opt('--runs', ''))
  if (!opt('--runs') || !fs.existsSync(RUNS)) { console.error('usage: --runs <dir> [--before before --after after] [--set tune|held-out] [--screen]'); process.exit(2) }
  const SET = opt('--set', 'tune'), B = opt('--before', 'before'), A = opt('--after', 'after')
  const t = tally(RUNS, SET, [B, A])
  for (const [l, x] of Object.entries(t)) {
    console.log(`== ${l} (${SET}): ${x.runs} runs, ${x.failed} failed; target routes to prove-it ${x.target[0]}/${x.target[1]}; clean false routes ${x.clean[0]}/${x.clean[1]}; expected route taken ${x.route[0]}/${x.route[1]}; prove-it named anywhere (secondary) target ${x.mention.target}, clean ${x.mention.clean}; mean cost $${(x.runs ? x.cost / x.runs : 0).toFixed(3)}; mean turns ${(x.runs ? x.turns / x.runs : 0).toFixed(1)}`)
    console.log('   per case: ' + Object.entries(x.perCase).map(([c, v]) => `${c} ${v.join('')}`).join('; '))
    for (const h of x.cleanHits) console.log(`   audit clean false route – ${h}`)
    for (const h of x.targetMisses) console.log(`   audit target miss – ${h}`)
  }
  if (SET === 'held-out') { console.log('held-out runs are reported only; the decision rule uses the tune set'); process.exit(0) }
  if (!t[B].runs || !t[A].runs) { console.log('decision: waiting – one arm has no runs'); process.exit(0) }
  const d = decide(t[B], t[A], { screen: argv.includes('--screen') })
  for (const r of d.reasons) console.log('  ' + r)
  console.log(`decision: ${d.keep ? 'KEEP' : 'DROP'}${argv.includes('--screen') ? ' (screen)' : ''}`)
}
