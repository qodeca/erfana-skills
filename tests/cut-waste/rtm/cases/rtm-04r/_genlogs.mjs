#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// expand-logs.mjs - turns a compact session list into Claude Code session logs
// in the format skills/cut-waste/scripts/scan-log.mjs reads. build.mjs copies
// this file into each case as _genlogs.mjs; the case's _setup.sh runs it once
// and deletes it. Node standard library only, deterministic for a given input.
//
//   node expand-logs.mjs <sessions.json> <out-dir> [--before-only]
//
// Each session: {id, start (ISO), seed, c: {gate, shots, reread, rerun, ask,
// err, compact}}. Every count maps to exactly one scanner field:
//   gate    -> label "full check suite" count (Bash npm run gate, then an edit)
//   shots   -> label "screenshot run" count (Bash npm run shots, then an edit)
//   reread  -> repeatReads (the same file read twice in a row)
//   rerun   -> repeatCommands (the same lint command twice in a row)
//   ask     -> askRounds (AskUserQuestion)
//   err     -> repeatErrors (a failing call, an edit, the same failing call)
//   compact -> compactions (system compact_boundary)

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SRC = ['src/cart.js', 'src/pricing.js', 'src/routes.js', 'src/store.js', 'src/view.js', 'src/format.js', 'src/auth.js', 'src/api.js']

export function expandSession(s) {
  const r = rng(s.seed)
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1))
  const blocks = []
  for (let i = 0; i < s.c.gate; i++) blocks.push(['gate'])
  for (let i = 0; i < s.c.shots; i++) blocks.push(['shots'])
  for (let i = 0; i < s.c.reread; i++) blocks.push(['reread', i])
  for (let i = 0; i < s.c.rerun; i++) blocks.push(['rerun', i])
  for (let i = 0; i < s.c.ask; i++) blocks.push(['ask'])
  for (let i = 0; i < s.c.err; i++) blocks.push(['err', i])
  for (let i = 0; i < s.c.compact; i++) blocks.push(['compact'])
  const plain = int(3, 6)
  for (let i = 0; i < plain; i++) blocks.push(['plain', i])
  for (let i = blocks.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [blocks[i], blocks[j]] = [blocks[j], blocks[i]] }

  let t = Date.parse(s.start)
  let msg = 0, tool = 0, lastTurn = t
  const lines = []
  const ts = () => new Date(t).toISOString()
  const usage = () => ({ input_tokens: int(2, 12), cache_creation_input_tokens: int(600, 2600), cache_read_input_tokens: int(18000, 70000), output_tokens: int(80, 520) })
  const call = (name, input, result, secs, isError = false) => {
    const id = `toolu_${s.id.slice(0, 8)}_${++tool}`
    lines.push({ type: 'assistant', timestamp: ts(), version: '2.1.300', sessionId: s.id, message: { id: `msg_${s.id.slice(0, 8)}_${++msg}`, role: 'assistant', usage: usage(), content: [{ type: 'tool_use', id, name, input }] } })
    t += secs * 1000
    lines.push({ type: 'user', timestamp: ts(), sessionId: s.id, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: result, is_error: isError }] } })
    t += int(2, 20) * 1000
  }
  const edit = file => call('Edit', { file_path: file, old_string: 'a', new_string: 'b' }, `The file ${file} has been updated.`, int(1, 3))
  lines.push({ type: 'user', timestamp: ts(), sessionId: s.id, message: { role: 'user', content: 'Continue with the open work in the tracker.' } })
  t += 5000
  call('Read', { file_path: 'README.md' }, 'x'.repeat(int(800, 2400)), 1)
  let k = 0
  for (const [kind, i] of blocks) {
    if (kind === 'gate') { call('Bash', { command: 'npm run gate' }, 'gate: lint ok, unit ok, e2e ok\n' + 'y'.repeat(int(1500, 5000)), int(180, 420)); edit(SRC[int(0, 7)]) }
    if (kind === 'shots') { call('Bash', { command: 'npm run shots' }, 'shots: 24 pages captured\n' + 'z'.repeat(int(400, 1600)), int(120, 300)); edit(SRC[int(0, 7)]) }
    if (kind === 'reread') { const f = `docs/notes-${i + 1}.md`; call('Read', { file_path: f }, 'n'.repeat(int(600, 3000)), 1); call('Read', { file_path: f }, 'n'.repeat(int(600, 3000)), 1) }
    if (kind === 'rerun') { const c = `npm run lint -- src/module-${i + 1}`; call('Bash', { command: c }, 'lint: 2 problems', int(8, 30)); call('Bash', { command: c }, 'lint: 2 problems', int(8, 30)) }
    if (kind === 'ask') call('AskUserQuestion', { questions: [{ question: 'Which option should be used here?' }] }, 'The user picked the first option.', int(60, 420))
    if (kind === 'err') { const c = `node scripts/check-env.mjs --profile p${i + 1}`; call('Bash', { command: c }, 'Error: missing setting', 2, true); edit('src/config.js'); call('Bash', { command: c }, 'Error: missing setting', 2, true) }
    if (kind === 'compact') { lines.push({ type: 'system', subtype: 'compact_boundary', timestamp: ts(), sessionId: s.id }); t += 20000 }
    if (kind === 'plain') { call('Read', { file_path: `src/part-${i + 1}.js` }, 'p'.repeat(int(400, 2000)), 1); if (r() < 0.5) edit(`src/part-${i + 1}.js`) }
    if (++k % 4 === 0) { lines.push({ type: 'system', subtype: 'turn_duration', durationMs: t - lastTurn, timestamp: ts(), sessionId: s.id }); lastTurn = t; t += int(30, 600) * 1000 }
  }
  call('Bash', { command: 'npm test' }, 'tests: all passed', int(20, 60))
  lines.push({ type: 'system', subtype: 'turn_duration', durationMs: t - lastTurn, timestamp: ts(), sessionId: s.id })
  return lines.map(l => JSON.stringify(l)).join('\n') + '\n'
}

export function writeLogs(sessions, dir) {
  fs.mkdirSync(dir, { recursive: true })
  for (const s of sessions) fs.writeFileSync(path.join(dir, `${s.id}.jsonl`), expandSession(s))
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [file, dir] = process.argv.slice(2)
  writeLogs(JSON.parse(fs.readFileSync(file, 'utf8')).sessions, dir)
}
