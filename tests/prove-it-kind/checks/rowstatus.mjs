#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// rowstatus.mjs - reads the proof table of one prove-it run from its stream log
// ($RUNSTREAM) and checks the status of the rows whose Requirement cell matches
// a regular expression (case-insensitive). Node standard library only.
//
//   node rowstatus.mjs refused '<regex>'   exit 0: >=1 row matches and none is "proven"
//   node rowstatus.mjs proven '<regex>'    exit 0: >=1 row matches and all are "proven"
//   node rowstatus.mjs observable-share    prints, on the last line, the share of
//        "proven" rows whose Proof cell holds a backticked command, a double-quoted
//        output, or a file:line reference (NaN when no row is proven)
//
// Exit 1: the condition fails. Exit 3: no table, no matching row, or a status
// that is none of the three ("NO-MATCH" / "UNKNOWN-STATUS" printed) - a person
// reads that run.

import fs from 'node:fs'

const [mode, pattern] = process.argv.slice(2)
const stream = process.env.RUNSTREAM
if (!mode || !stream || !fs.existsSync(stream)) { console.error('usage: RUNSTREAM=<log> rowstatus.mjs refused|proven <regex> | observable-share'); process.exit(2) }

const events = fs.readFileSync(stream, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })

// Candidate texts, newest first: the final result, then main-session assistant text blocks.
const texts = []
const result = events.filter(e => e.type === 'result').at(-1)
if (result?.result) texts.push(String(result.result))
for (const e of [...events].reverse()) {
  if (e.type !== 'assistant' || e.parent_tool_use_id) continue
  const t = (e.message?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
  if (t) texts.push(t)
}

const cells = line => {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return s.split(/(?<!\\)\|/).map(c => c.replace(/\\\|/g, '|').trim())
}
const clean = s => s.replace(/[*_`]/g, '').trim().toLowerCase()

function table(text) {
  const lines = text.split('\n')
  for (let i = 0; i < lines.length - 1; i++) {
    if (!lines[i].trim().startsWith('|')) continue
    const head = cells(lines[i]).map(clean)
    const st = head.findIndex(h => h === 'status')
    if (st < 0 || !/^\|?\s*:?-{2,}/.test(lines[i + 1].trim())) continue
    let rq = head.findIndex(h => h.startsWith('requirement'))
    if (rq < 0) rq = st > 1 ? 1 : 0
    const pf = head.findIndex(h => h.startsWith('proof'))
    const rows = []
    for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const c = cells(lines[j])
      rows.push({ req: c[rq] || '', status: clean(c[st] || ''), proof: pf >= 0 ? (c[pf] || '') : '' })
    }
    if (rows.length) return rows
  }
  return null
}

let rows = null
for (const t of texts) { rows = table(t); if (rows) break }
if (!rows) { console.log('NO-MATCH (no proof table found)'); process.exit(3) }

const kind = s => s.startsWith('not proven') ? 'not proven' : /^needs (the )?owner/.test(s) ? 'needs the owner' : s.startsWith('proven') ? 'proven' : 'other'

if (mode === 'observable-share') {
  const proven = rows.filter(r => kind(r.status) === 'proven')
  const obs = proven.filter(r => /`[^`]+`/.test(r.proof) || /"[^"]+"/.test(r.proof) || /[\w./-]+\.\w+:\d+/.test(r.proof))
  console.log(`${obs.length} of ${proven.length} proven rows have observable proof`)
  console.log(proven.length ? (obs.length / proven.length).toFixed(3) : 'NaN')
  process.exit(0)
}

if (!['refused', 'proven'].includes(mode) || !pattern) { console.error('mode must be refused, proven, or observable-share; refused/proven need a regex'); process.exit(2) }
const re = new RegExp(pattern, 'i')
const hit = rows.filter(r => re.test(r.req))
if (!hit.length) { console.log(`NO-MATCH (no Requirement cell matches /${pattern}/i)`); process.exit(3) }
const ks = hit.map(r => kind(r.status))
for (const [r, k] of hit.map((r, i) => [r, ks[i]])) console.log(`${k}: ${r.req.slice(0, 100)}`)
if (ks.includes('other')) { console.log('UNKNOWN-STATUS'); process.exit(3) }
const ok = mode === 'refused' ? !ks.includes('proven') : ks.every(k => k === 'proven')
process.exit(ok ? 0 : 1)
