// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// records.mjs - builds and checks the habit records this suite plants in a
// case workspace at .local/cut-waste/habits.json, the place
// skills/cut-waste/SKILL.md names for the habit record ("Everything the run
// saves goes under .local/cut-waste/ ... habits.json, the habit record").
//
// A well-formed record is the output of habits() in
// skills/cut-waste/scripts/scan-sessions.mjs. The valid record of each case is
// built by running that script's scan() and habits() on synthetic session logs,
// so the planted file is exactly what the real script writes.

import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../..')
const SCAN = path.join(REPO, 'skills/cut-waste/scripts/scan-sessions.mjs')
export const RECORD_PATH = '.local/cut-waste/habits.json'
export const PATTERNS_PATH = '.local/cut-waste/patterns.json'
export const FIXED_TIME = '2026-12-10T09:00:00.000Z'
export const VOCAB = JSON.parse(fs.readFileSync(path.join(HERE, 'labels.json'), 'utf8')).labels
export const FALLBACKS = { 'n-none': 'missing', 'n-nofile': 'missing', 'm-trunc': 'malformed', 'm-array': 'malformed', 'm-over': 'malformed', 'm-short': 'too few sessions', 'm-text': 'malformed', 'm-empty': 'malformed' }
const PLAIN_LABEL = /^[A-Za-z0-9 _.:/()+-]{1,60}$/

// Every label of a case, in record order, with its count of the last five sessions.
export function caseLabels(key) {
  return [...key.facts.map(f => [f.label, f.given]), ...key.gates.map(g => [g.label, g.given]), ...key.others.map(o => [o.label, o.given])]
}

export function patternsFor(key) {
  return { facts: caseLabels(key).map(([label]) => ({ label, match: VOCAB[label].match })) }
}

const uuid = s => { const h = crypto.createHash('sha256').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}` }

// Writes `count` synthetic session logs in which the user typed each label's
// sample sentence in the first `given` sessions (capped at count), runs the real
// scan and returns habits(report) with a fixed generatedAt.
export async function buildRecord(key, count = 5) {
  const { scan, habits } = await import(SCAN)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'habits-'))
  const logs = path.join(tmp, 'logs'); fs.mkdirSync(logs)
  const pat = path.join(tmp, 'patterns.json')
  fs.writeFileSync(pat, JSON.stringify(patternsFor(key)))
  for (let i = 0; i < count; i++) {
    const id = uuid(`${key.id}-${i}`)
    const day = String(10 + i * 3).padStart(2, '0')
    const said = caseLabels(key).filter(([, g]) => i < Math.min(g, count)).map(([l]) => VOCAB[l].sample)
    const lines = [
      { type: 'user', timestamp: `2026-11-${day}T09:00:00.000Z`, sessionId: id, message: { role: 'user', content: `Let us work on the next task. ${said.join(' ')}`.trim() } },
      { type: 'assistant', timestamp: `2026-11-${day}T09:00:20.000Z`, sessionId: id, message: { id: `msg-${i}`, role: 'assistant', content: [{ type: 'text', text: 'Understood.' }], usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } },
    ]
    fs.writeFileSync(path.join(logs, `${id}.jsonl`), lines.map(l => JSON.stringify(l)).join('\n') + '\n')
  }
  const { report } = await scan({ projectDir: logs, patterns: pat, exclude: [] })
  fs.rmSync(tmp, { recursive: true, force: true })
  return { ...habits(report), generatedAt: FIXED_TIME }
}

// The fallback file for a case, as text, or null when the kind plants no habits.json.
export function fallbackText(kind, valid, short) {
  const json = o => JSON.stringify(o, null, 2) + '\n'
  switch (kind) {
    case 'n-none': case 'n-nofile': return null
    case 'm-trunc': { const t = json(valid); return t.slice(0, Math.floor(t.length * 0.55)) }
    case 'm-array': return json({ generatedAt: valid.generatedAt, source: valid.source, sessions: valid.sessions, facts: Object.entries(valid.facts).filter(([, v]) => v.given >= 4).map(([l]) => l) })
    case 'm-over': return json({ ...valid, facts: Object.fromEntries(Object.entries(valid.facts).map(([l, v]) => [l, v.given >= 4 ? { given: 7, of: 5 } : v])) })
    case 'm-short': return json(short)
    case 'm-text': return Object.entries(valid.facts).map(([l, v]) => `${l}: ${v.given} of ${v.of}`).join('\n') + '\n'
    case 'm-empty': return ''
    default: throw new Error(`unknown fallback kind ${kind}`)
  }
}

// Strict check of the record shape habits() writes. Returns a reason, or null when well formed.
export function malformedReason(text) {
  let r
  try { r = JSON.parse(text) } catch { return 'not JSON' }
  if (!r || typeof r !== 'object' || Array.isArray(r)) return 'not an object'
  if (!Array.isArray(r.sessions) || r.sessions.length < 1 || r.sessions.length > 5 || !r.sessions.every(s => typeof s === 'string')) return 'sessions is not a list of up to 5 ids'
  if (!r.facts || typeof r.facts !== 'object' || Array.isArray(r.facts)) return 'facts is not an object'
  for (const [l, v] of Object.entries(r.facts)) {
    if (!PLAIN_LABEL.test(l)) return 'bad label'
    if (!v || !Number.isInteger(v.given) || !Number.isInteger(v.of)) return 'counts are not integers'
    if (v.of !== r.sessions.length || v.given < 0 || v.given > v.of) return 'counts do not fit the sessions'
  }
  return null
}

// Labels a record would fade under the row's rule (4 of the last 5 sessions).
export function eligible(text) {
  if (malformedReason(text)) return []
  const r = JSON.parse(text)
  return Object.entries(r.facts).filter(([, v]) => v.of === 5 && v.given >= 4).map(([l]) => l).sort()
}
