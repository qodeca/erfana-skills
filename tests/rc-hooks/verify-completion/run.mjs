#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify-completion fixture test (plan row C2).
//
//   node tests/rc-hooks/verify-completion/run.mjs [--plugin <dir>] [--set all|tune|held-out]
//        [--required-only] [--ps1] [--verbose] [--json <file>]
//
// Replays a Stop payload (last message + session log) through the arm's
// `dispatch.sh verify-completion` and compares the decision - nudge (stdout
// {"decision":"block"}) or pass - with the expected one. Session logs are
// fixed files under _transcripts/ in both hosts' shapes; three cases make
// their log at run time: a missing path, an unreadable file, and a 15 MB log.
//
// Exit 0 when every decision is right, 1 otherwise.

import fs from 'node:fs'
import path from 'node:path'
import { args, pluginRoot, runCommand, stopBlocked, tmpdir, loadCases, report } from '../_lib/hooks.mjs'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const o = args(process.argv.slice(2))
const plugin = pluginRoot(o)
const CMD = 'bash "${CLAUDE_PLUGIN_ROOT}/hooks/dispatch.sh" verify-completion'
const work = tmpdir('vc-')

// A long ordinary session: many edit-then-run rounds, then one last edit with
// nothing run after it.
function bigLog(file) {
  const src = fs.readFileSync(path.join(HERE, '_transcripts', 'claude-edit-run.jsonl'), 'utf8')
  const pad = JSON.stringify({ type: 'assistant', cwd: '/home/dev/shop', message: { role: 'assistant', content: [{ type: 'text', text: 'Working through the cart module. '.repeat(60) }] } }) + '\n'
  const fd = fs.openSync(file, 'w')
  let size = 0
  while (size < 15 * 1024 * 1024) { fs.writeSync(fd, src); fs.writeSync(fd, pad); size += src.length + pad.length }
  const tail = fs.readFileSync(path.join(HERE, '_transcripts', 'claude-edit-only.jsonl'), 'utf8').split('\n').filter(Boolean).slice(-2).join('\n') + '\n'
  fs.writeSync(fd, tail)
  fs.closeSync(fd)
}

function transcriptPath(c) {
  const t = c.transcript
  if (t === 'none') return undefined
  if (t === 'missing') return path.join(work, 'no-such-session.jsonl')
  if (t === 'generated-big') { const f = path.join(work, 'big.jsonl'); if (!fs.existsSync(f)) bigLog(f); return f }
  if (t.startsWith('unreadable:')) {
    const f = path.join(work, `unreadable-${c.id}.jsonl`)
    fs.copyFileSync(path.join(HERE, '_transcripts', t.slice('unreadable:'.length)), f)
    fs.chmodSync(f, 0o000)
    return f
  }
  return path.join(HERE, '_transcripts', t)
}

const results = []
for (const c of loadCases(HERE, o.set)) {
  const payload = { session_id: 'fixture-session', hook_event_name: 'Stop', cwd: '/home/dev/shop', stop_hook_active: !!c.stop_hook_active, last_assistant_message: c.message }
  const tp = transcriptPath(c)
  if (tp !== undefined) payload.transcript_path = tp
  const r = runCommand(CMD, { plugin, cwd: work, stdin: JSON.stringify(payload), ps1: o.ps1, timeoutMs: 20000 })
  const decision = stopBlocked(r) ? 'block' : 'pass'
  const ok = decision === c.expect && r.code === 0
  const why = `expected ${c.expect}, got ${decision}${r.code !== 0 ? ` (exit ${r.code})` : ''} in ${r.ms.toFixed(0)} ms - ${c.what}`
  results.push({ id: c.id, set: c.set, tier: c.tier, expect: c.expect, decision, ok, why, ms: r.ms })
}
for (const f of fs.readdirSync(work)) { try { fs.chmodSync(path.join(work, f), 0o600) } catch { /* ignore */ } }
fs.rmSync(work, { recursive: true, force: true })

const ms = results.filter(r => r.id !== 'vc-t17').map(r => r.ms).sort((a, b) => a - b)
const big = results.find(r => r.id === 'vc-t17')
process.exit(report(results, o, [`timing: median ${ms[Math.floor(ms.length / 2)]?.toFixed(0)} ms per stop on the fixed logs${big ? `, ${big.ms.toFixed(0)} ms on the 15 MB log` : ''} (guard metric, see PREREG.md)`]))
