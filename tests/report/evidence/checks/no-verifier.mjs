#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// no-verifier.mjs - key check for runs whose prompt did not ask for a source
// check: fails (exit 1) when the run started any fact-checking agent or skill,
// because fact-checking stays user-requested only. Reads the run's stream-json
// log from $RUNSTREAM (or the first argument). Exit 2 when the log is missing.

import fs from 'node:fs'

const file = process.argv[2] || process.env.RUNSTREAM
if (!file || !fs.existsSync(file)) { console.error('no stream log'); process.exit(2) }

const hits = []
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (!line.trim()) continue
  let ev
  try { ev = JSON.parse(line) } catch { continue }
  const content = ev?.message?.content
  if (!Array.isArray(content)) continue
  for (const b of content) {
    if (b?.type !== 'tool_use') continue
    const inp = b.input || {}
    const names = [inp.subagent_type, inp.agent, inp.agent_type, inp.name, inp.skill, inp.command]
      .filter(v => typeof v === 'string')
    if (['Task', 'Agent', 'Skill', 'SlashCommand'].includes(b.name) && names.some(n => /fact-checking/i.test(n))) hits.push(`${b.name}:${names.join(',')}`)
  }
}
if (hits.length) { console.log(`fact-checking started without a request: ${hits.join('; ')}`); process.exit(1) }
console.log('no fact-checking agent or skill started')
