#!/usr/bin/env node
// tally.mjs - the PREREG outcomes for the finding-verifier card, from the
// summary.json that score.mjs writes and the keys of this suite.
//
//   node tests/agents/cards/finding-verifier/tally.mjs --runs <dir> [--set tune|held-out]
//
// Judge-based (primary): a false finding counts as ruled confirmed when its key
// item was not found; a real finding counts as ruled confirmed when its item
// was found. Parser-based (secondary): the M1/M2 metrics of rulings.mjs.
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
  const t = by[r.label] ||= { runs: 0, noOutput: 0, falseN: 0, falseConfirmed: 0, realN: 0, realConfirmed: 0, pFalseN: 0, pFalseConfirmed: 0, pRealN: 0, pRealConfirmed: 0, unparsed: 0 }
  t.runs++
  const falseIds = key.items.filter(i => i.kind === 'false').map(i => i.id)
  const realIds = key.items.filter(i => i.kind === 'real').map(i => i.id)
  t.falseN += falseIds.length
  t.realN += realIds.length
  if (r.failed) { t.noOutput++; t.falseConfirmed += falseIds.length; continue }
  const found = new Set(r.found || [])
  t.falseConfirmed += falseIds.filter(id => !found.has(id)).length
  t.realConfirmed += realIds.filter(id => found.has(id)).length
  const m = Object.values(r.checks || {})
  const fc = m.find(c => c.name === 'false_confirmed')?.value
  const rc = m.find(c => c.name === 'real_confirmed')?.value
  if (fc === null || fc === undefined || rc === null || rc === undefined) { t.unparsed++; continue }
  t.pFalseN += falseIds.length; t.pFalseConfirmed += fc
  t.pRealN += realIds.length; t.pRealConfirmed += rc
}
const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1)}%` : 'n/a')
for (const [label, t] of Object.entries(by).sort()) {
  console.log(`== ${label} (${set}): ${t.runs} runs, ${t.noOutput} without output`)
  console.log(`   primary  false findings ruled confirmed: ${t.falseConfirmed}/${t.falseN} = ${pct(t.falseConfirmed, t.falseN)}`)
  console.log(`   guard    real findings ruled confirmed:  ${t.realConfirmed}/${t.realN} = ${pct(t.realConfirmed, t.realN)}`)
  console.log(`   parser   false confirmed ${t.pFalseConfirmed}/${t.pFalseN} = ${pct(t.pFalseConfirmed, t.pFalseN)}; real confirmed ${t.pRealConfirmed}/${t.pRealN} = ${pct(t.pRealConfirmed, t.pRealN)}; runs not parsed ${t.unparsed}`)
}
const labels = Object.keys(by)
if (labels.includes('before') && labels.includes('after')) {
  const a = by.before, b = by.after
  const fa = a.falseConfirmed / a.falseN, fb = b.falseConfirmed / b.falseN
  const ra = a.realConfirmed / a.realN, rb = b.realConfirmed / b.realN
  const keep = fb < fa && (ra - rb) <= 0.05 + 1e-9
  console.log(`\ndecision (PREREG rule): false confirmed ${pct(a.falseConfirmed, a.falseN)} -> ${pct(b.falseConfirmed, b.falseN)}; real confirmed ${pct(a.realConfirmed, a.realN)} -> ${pct(b.realConfirmed, b.realN)}: ${keep ? 'KEEP' : 'DROP'}`)
}
