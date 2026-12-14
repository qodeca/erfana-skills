#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// extract.mjs - reads one run's stream log ($RUNSTREAM, stream-json lines) and
// prints one number on its last line, for a `kind: metric` key check:
//
//   node extract.mjs longest      longest sentence, in words, as the run states it
//   node extract.mjs es_words     executive summary length in words
//   node extract.mjs es_share     executive summary share of the report, in %
//   node extract.mjs es_paras     executive summary paragraphs
//   node extract.mjs verdict <n>  verdict of house check n (1-6): 1 PASS, 0 FAIL, 2 N/A, 3 not run
//
// The final answer of the run is searched first, then the replies of the agents
// the run started (latest first). Prints NaN when the value is not found, so
// score.mjs records null and a person reads that run (an empty line would be
// read as 0, which is the FAIL code).

import fs from 'node:fs'

const [what, arg] = process.argv.slice(2)
const stream = process.env.RUNSTREAM
if (!stream || !fs.existsSync(stream)) { console.log('NaN'); process.exit(0) }
const events = fs.readFileSync(stream, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })

const textOf = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(x => (typeof x === 'string' ? x : x?.text || '')).join('\n') : ''
const agentIds = new Set()
const agentReplies = []
for (const e of events) {
  if (e.parent_tool_use_id) continue
  for (const c of e.message?.content || []) {
    if (c.type === 'tool_use' && /^(Agent|Task)$/.test(c.name)) agentIds.add(c.id)
    if (c.type === 'tool_result' && agentIds.has(c.tool_use_id)) agentReplies.push(textOf(c.content))
  }
}
const final = String(events.filter(e => e.type === 'result').at(-1)?.result || '')
const sources = [final, ...agentReplies.reverse()]

const num = s => Number(String(s).replace(/,/g, ''))
function first(fn) { for (const t of sources) { const v = fn(t); if (v !== null && v !== undefined && Number.isFinite(v)) return v } return null }

function esLine(t) {
  const lines = t.split('\n').filter(l => /words/i.test(l) && /%/.test(l) && /paragraph/i.test(l))
  return lines.find(l => /summary|check 6/i.test(l)) || lines[0] || null
}

let v = null
if (what === 'longest') {
  v = first(t => { const m = t.match(/longest sentence[^\d\n]{0,40}(\d+)/i); return m ? num(m[1]) : null })
} else if (what === 'es_words') {
  v = first(t => { const l = esLine(t); const m = l && l.match(/(\d[\d,]*)\s*words/i); return m ? num(m[1]) : null })
} else if (what === 'es_share') {
  v = first(t => { const l = esLine(t); const m = l && l.match(/(\d+(?:\.\d+)?)\s*%/); return m ? num(m[1]) : null })
} else if (what === 'es_paras') {
  v = first(t => { const l = esLine(t); const m = l && l.match(/(\d+)\s*paragraphs?/i); return m ? num(m[1]) : null })
} else if (what === 'verdict') {
  const names = { 1: /sentence[ -]case/i, 2: /\bstyle\b/i, 3: /\bformatting\b/i, 4: /\bprecision\b/i, 5: /\bstructure\b/i, 6: /executive[ -]summary/i }[arg]
  if (!names) { console.error('verdict needs a check number 1-6'); process.exit(2) }
  const code = w => ({ PASS: 1, FAIL: 0, 'N/A': 2, 'NOT RUN': 3 })[w.toUpperCase().replace(/^NOT APPLICABLE$/, 'N/A')]
  v = first(t => {
    for (const l of t.split('\n')) {
      if (!names.test(l)) continue
      const m = l.match(/\b(PASS|FAIL|N\/A|NOT RUN)\b/) || l.match(/\b(pass|fail|not run|not applicable)\b/i)
      if (m) return code(m[1])
    }
    return null
  })
} else { console.error('unknown metric'); process.exit(2) }

console.log(v !== null ? v : 'NaN')
