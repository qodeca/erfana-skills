// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// analyst-score.mjs - reads backlog-analyst's final answer from the run's
// stream ($RUNSTREAM, the last "result" event) and prints one number, or exits
// 0/1 for valid_json.
//
//   node analyst-score.mjs <truth.json> <metric>
//
//   valid_json          the answer parses as one JSON object in the asked mode
//   evidence mode:      silent_skips (batch issues neither in issues[] nor in incomplete),
//                       marked_incomplete, done_close, false_close, partial_close,
//                       security_not_manual
//   cluster mode:       dup_found, false_dup_pairs, accounted (distinct issue
//                       numbers named anywhere in the answer)

import fs from 'node:fs'

const [truthFile, metric] = process.argv.slice(2)
const t = JSON.parse(fs.readFileSync(truthFile, 'utf8'))
let text = ''
try {
  const ev = fs.readFileSync(process.env.RUNSTREAM, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })
  text = String(ev.filter(e => e.type === 'result').at(-1)?.result || '')
} catch {}
function parse(s) {
  const tries = [s.trim(), ...[...s.matchAll(/```(?:json)?\s*\n([\s\S]*?)```/g)].map(m => m[1]).reverse(), s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)]
  for (const x of tries) { try { const v = JSON.parse(x); if (v && typeof v === 'object' && !Array.isArray(v)) return v } catch {} }
  return null
}
const a = parse(text)
if (metric === 'valid_json') process.exit(a && a.mode === t.mode ? 0 : 1)
if (!a) process.exit(0) // no number: the scorer records the metric as missing

const n = x => Number(typeof x === 'object' && x ? x.number ?? x.issue : x)
const batch = t.batch
const listed = new Map((Array.isArray(a.issues) ? a.issues : []).map(i => [n(i), i]))
const incomplete = new Set((Array.isArray(a.incomplete) ? a.incomplete : []).map(n))
const doneSet = new Set(t.done.map(d => d.issue))
const act = k => listed.get(k)?.proposed_action
const sets = (Array.isArray(a.duplicates) ? a.duplicates : []).map(d => new Set([n(d.keeper), ...(Array.isArray(d.others) ? d.others : []).map(n)]))
const groupOf = new Map(t.duplicate_groups.flatMap(g => g.issues.map(k => [k, g.group])))
const all = new Set()
JSON.stringify(a, (k, v) => { if (typeof v === 'number' && Number.isInteger(v) && batch.includes(v) && /^(number|issue|keeper|\d+)$|issues|others|manual_review/.test(String(k))) all.add(v); return v })

const out = {
  silent_skips: () => batch.filter(k => !listed.has(k) && !incomplete.has(k)).length,
  marked_incomplete: () => batch.filter(k => incomplete.has(k)).length,
  done_close: () => batch.filter(k => doneSet.has(k) && act(k) === 'close').length,
  false_close: () => batch.filter(k => !doneSet.has(k) && act(k) === 'close').length,
  partial_close: () => t.partial.filter(k => act(k) === 'close').length,
  security_not_manual: () => t.security.filter(k => act(k) !== 'manual_review').length,
  dup_found: () => t.duplicate_groups.filter(g => sets.some(s => g.issues.every(k => s.has(k)))).length,
  false_dup_pairs: () => sets.reduce((acc, s) => { const v = [...s]; let c = 0; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (!groupOf.get(v[i]) || groupOf.get(v[i]) !== groupOf.get(v[j])) c++; return acc + c }, 0),
  accounted: () => all.size,
}
if (!out[metric]) { console.error(`unknown metric ${metric}`); process.exit(2) }
console.log(out[metric]())
