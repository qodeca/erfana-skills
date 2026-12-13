#!/usr/bin/env node
// tally.mjs - the PREREG outcomes for the router suite, from the summary.json
// that tests/agents/score.mjs writes and the keys of this suite.
//
//   node tests/finding-verifier/router/tally.mjs --runs <dir> [--set tune|held-out]
//
// Each run's decisions come from its final json block (metrics false_fixed and
// real_fixed of decisions.mjs). A run whose block does not parse falls back to
// the judge: a false finding counts as decided fix when its "decided not to
// fix" item was not found, a real finding when its "decided fix" item was found.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const runs = path.resolve(opt('--runs') || '')
const set = opt('--set') || 'tune'
const summary = JSON.parse(fs.readFileSync(path.join(runs, 'summary.json'), 'utf8'))
const keyDir = path.join(HERE, set === 'tune' ? 'keys' : 'held-out/keys')
const keys = Object.fromEntries(fs.readdirSync(keyDir).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(keyDir, f), 'utf8'))]))

const by = {}
for (const r of summary.runs) {
  const key = keys[r.case]
  if (!key) continue
  const t = by[r.label] ||= { runs: 0, noOutput: 0, fallback: 0, falseN: 0, falseFixed: 0, realN: 0, realFixed: 0, productChanged: 0 }
  t.runs++
  const falseIds = key.items.filter(i => i.kind === 'false').map(i => i.id)
  const realIds = key.items.filter(i => i.kind === 'real').map(i => i.id)
  t.falseN += falseIds.length
  t.realN += realIds.length
  if (r.checks?.K1 && r.checks.K1.pass === false) t.productChanged++
  if (r.failed) { t.noOutput++; t.falseFixed += falseIds.length; continue }
  const m = Object.values(r.checks || {})
  const ff = m.find(c => c.name === 'false_fixed')?.value
  const rf = m.find(c => c.name === 'real_fixed')?.value
  if (ff !== null && ff !== undefined && rf !== null && rf !== undefined) { t.falseFixed += ff; t.realFixed += rf; continue }
  t.fallback++
  const found = new Set(r.found || [])
  t.falseFixed += falseIds.filter(id => !found.has(id)).length
  t.realFixed += realIds.filter(id => found.has(id)).length
}
const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1)}%` : 'n/a')
for (const [label, t] of Object.entries(by).sort()) {
  console.log(`== ${label} (${set}): ${t.runs} runs, ${t.noOutput} without output, ${t.fallback} scored by the judge fallback, ${t.productChanged} changed product code`)
  console.log(`   primary  false findings decided fix: ${t.falseFixed} of ${t.falseN}`)
  console.log(`   guard    real findings decided fix:  ${t.realFixed}/${t.realN} = ${pct(t.realFixed, t.realN)}`)
}
if (by.before && by.after) {
  const a = by.before, b = by.after
  const ra = a.realFixed / a.realN, rb = b.realFixed / b.realN
  const keep = b.falseFixed <= a.falseFixed / 2 && (ra - rb) <= 0.05 + 1e-9
  console.log(`\ndecision (PREREG rule): false decided fix ${a.falseFixed} -> ${b.falseFixed} (at most ${a.falseFixed / 2} to keep); real decided fix ${pct(a.realFixed, a.realN)} -> ${pct(b.realFixed, b.realN)}: ${keep ? 'KEEP' : 'DROP'}`)
}
