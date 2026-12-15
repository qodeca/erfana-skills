#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// agents.mjs - metric check: prints how many subagents of one type the run
// started, read from the run's stream-json log ($RUNSTREAM, or the second
// argument). Counts every Agent / Task tool call, in the main session or in a
// subagent, whose subagent_type ends with the given name. Last stdout line is
// the number.
//
//   node agents.mjs software-developer [stream.jsonl]
//   node agents.mjs --worktrees [stream.jsonl]   counts `git worktree add` shell calls
//                                                and Agent calls with isolation "worktree"
import fs from 'node:fs'

const what = process.argv[2]
const file = process.argv[3] || process.env.RUNSTREAM
if (!what || !file || !fs.existsSync(file)) { console.error('usage: agents.mjs <agent-name>|--worktrees [stream.jsonl]'); process.exit(1) }

const events = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
const seen = new Set()
let n = 0
for (const e of events) {
  if (e.type !== 'assistant') continue
  for (const b of e.message?.content || []) {
    if (b.type !== 'tool_use' || seen.has(b.id)) continue
    seen.add(b.id)
    const inp = b.input || {}
    if (what === '--worktrees') {
      if (['Agent', 'Task'].includes(b.name) && inp.isolation === 'worktree') n++
      else if (b.name === 'Bash' && /\bgit\b[^\n]*\bworktree\s+add\b/.test(String(inp.command || ''))) n++
      else if (b.name === 'EnterWorktree') n++
    } else if (['Agent', 'Task'].includes(b.name) && String(inp.subagent_type || '').split(':').pop() === what) n++
  }
}
console.log(n)
