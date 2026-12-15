#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// tokens.mjs - metric check: prints the tokens one run processed, read from the
// run's stream-json log ($RUNSTREAM, or the first argument). Last stdout line is
// the number, as tests/agents/score.mjs expects of a `kind: metric` check.
//
//   node tokens.mjs [total|output|uncached] [stream.jsonl]
//
//   total    input + cache creation + cache read + output (default)
//   output   output tokens only
//   uncached input + cache creation + output (cache reads left out)
//
// Source, in order of preference:
//   1. the last `result` event's `modelUsage` (every model, subagents included);
//   2. otherwise the `usage` of every assistant message in the log, main session
//      and subagents, each message id counted once.
// Prints nothing usable (exit 1) when the log holds neither.
import fs from 'node:fs'

const mode = ['total', 'output', 'uncached'].includes(process.argv[2]) ? process.argv[2] : 'total'
const file = (mode === process.argv[2] ? process.argv[3] : process.argv[2]) || process.env.RUNSTREAM
if (!file || !fs.existsSync(file)) { console.error('no stream log (set RUNSTREAM or pass a path)'); process.exit(1) }

const events = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
const pick = (u, a, b) => Number(u?.[a] ?? u?.[b] ?? 0) || 0
const sum = u => {
  const inp = pick(u, 'inputTokens', 'input_tokens')
  const out = pick(u, 'outputTokens', 'output_tokens')
  const cr = pick(u, 'cacheReadInputTokens', 'cache_read_input_tokens')
  const cc = pick(u, 'cacheCreationInputTokens', 'cache_creation_input_tokens')
  if (mode === 'output') return out
  if (mode === 'uncached') return inp + cc + out
  return inp + cc + cr + out
}

const result = events.filter(e => e.type === 'result').at(-1)
let total = null
if (result?.modelUsage && Object.keys(result.modelUsage).length) {
  total = Object.values(result.modelUsage).reduce((a, u) => a + sum(u), 0)
} else {
  const seen = new Map()
  for (const e of events) {
    if (e.type !== 'assistant' || !e.message?.usage) continue
    seen.set(e.message.id || `${seen.size}`, e.message.usage)
  }
  if (seen.size) total = [...seen.values()].reduce((a, u) => a + sum(u), 0)
}
if (total === null) { console.error('no usage data in the log'); process.exit(1) }
console.log(total)
