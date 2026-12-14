#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// checker-usage.mjs - reads one run's stream-json log ($RUNSTREAM) and prints a
// number on its last line, for tests/agents/score.mjs (kind: metric):
//
//   node checker-usage.mjs starts   how many times the humanize-checker agent was started
//   node checker-usage.mjs tokens   total tokens the host reports for those agent calls
//
// Prints NaN (a null metric) when the log is missing or, for tokens, when the
// host's tool result carries no token count; read the log by hand then. (An
// empty line would be read by score.mjs as 0.)

import fs from 'node:fs'

const mode = process.argv[2]
const file = process.env.RUNSTREAM
if (!file || !fs.existsSync(file) || !['starts', 'tokens'].includes(mode)) { console.log('NaN'); process.exit(0) }

const events = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })
const ids = new Set()
for (const e of events) {
  if (e.type !== 'assistant') continue
  for (const c of e.message?.content || []) {
    if (c.type === 'tool_use' && /humanize-checker/.test(JSON.stringify(c.input || {}))) ids.add(c.id)
  }
}
if (mode === 'starts') { console.log(ids.size); process.exit(0) }

// Token count: the host attaches a summary of each finished agent call to the
// user event that carries its tool_result. Field names differ between versions,
// so take the first token total found in that summary.
const pick = o => {
  if (!o || typeof o !== 'object') return null
  for (const k of ['totalTokens', 'total_tokens']) if (Number.isFinite(o[k])) return o[k]
  const u = o.usage
  if (u && typeof u === 'object') {
    const s = ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'].reduce((a, k) => a + (Number(u[k]) || 0), 0)
    if (s > 0) return s
  }
  return null
}
let total = 0, seen = 0
for (const e of events) {
  if (e.type !== 'user') continue
  const hit = (e.message?.content || []).some(c => c.type === 'tool_result' && ids.has(c.tool_use_id))
  if (!hit) continue
  const t = pick(e.tool_use_result) ?? pick(e.toolUseResult)
  if (t !== null) { total += t; seen++ }
}
if (ids.size === 0) console.log(0)
else console.log(seen ? total : 'NaN')
