// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// route.mjs - decides, from one saved run, where the reply routes the user.
// Shared by route-check.mjs (key checks for score.mjs), primary.mjs and verify.mjs.
//
// Primary measure – the route (firstRoute): the next step the reply recommends,
// read as the FIRST erfana skill or command it names. In order:
//   1. the first skill-tool call of the run for an erfana skill other than the
//      router itself (a skill the run started is the route it took);
//   2. otherwise the earliest erfana skill or command named in the final reply
//      (the `result` text; else the last assistant text; else the record's
//      text), as erfana:<name> or /erfana:<name>, or as the bare /<name>
//      (both forms are registered). Only names of today's skills and commands
//      count; agent names such as erfana:spec-validator and the router itself
//      are skipped.
// So "Stick with erfana:issue ... once it is finished, run /erfana:prove-it"
// routes to issue, and "First /erfana:prove-it, then /erfana:finish pr" routes
// to prove-it. The same reading applies to both arms.
//
// Secondary measure – a mention (names): the skill appears anywhere in any
// assistant text or skill-tool call, as before. It is reported, not decided on.

import fs from 'node:fs'

export const SKILLS = ['agent', 'article', 'autopilot', 'backlog', 'coordinate', 'cut-waste', 'design', 'draft-goal',
  'expert-panel', 'fact-checking', 'finish', 'grill-me', 'handoff', 'humanize', 'issue', 'next-batch', 'prompt',
  'prove-it', 'raise-the-bar', 'report', 'skill', 'spec']
export const COMMANDS = ['cleanup', 'doc-update', 'explain-issue', 'lens-review', 'project-status', 'session-status', 'session-watch']
const ROUTES = [...SKILLS, ...COMMANDS]

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ALT = ROUTES.slice().sort((a, b) => b.length - a.length).map(esc).join('|')
// erfana:<name> (any prefix but a word char or hyphen), or a bare /<name> that is
// not part of a path or another token.
const ANY_RE = new RegExp(`(?:(?<![\\w-])erfana:(${ALT})|(?<![\\w:/.-])/(${ALT}))(?![\\w-])`, 'gi')

export function nameRe(skill) {
  return new RegExp(`(?:(?<![\\w-])erfana:${esc(skill)}|(?<![\\w:/.-])/${esc(skill)})(?![\\w-])`, 'i')
}

const norm = s => String(s || '').trim().replace(/^\//, '').replace(/^erfana:/i, '').toLowerCase()

// Reads a stream-json log: all assistant text, the skill-tool calls in order,
// and the final reply text.
export function readStream(streamText, finalText = '') {
  const texts = [], skills = []
  let result = '', lastAssistant = ''
  for (const line of String(streamText || '').split('\n')) {
    if (!line.trim()) continue
    let e
    try { e = JSON.parse(line) } catch { continue }
    if (e.type === 'assistant') {
      const t = []
      for (const b of e.message?.content || []) {
        if (b.type === 'text') { texts.push(b.text); t.push(b.text) }
        if (b.type === 'tool_use' && b.name === 'Skill') skills.push(String(b.input?.skill ?? b.input?.command ?? b.input?.name ?? ''))
      }
      if (t.length) lastAssistant = t.join('\n')
    }
    if (e.type === 'result' && e.result) { texts.push(String(e.result)); result = String(e.result) }
  }
  if (finalText) texts.push(finalText)
  return { text: texts.join('\n'), skills, reply: result || lastAssistant || finalText || '' }
}

// Secondary: named anywhere.
export function names(run, skill) {
  if (nameRe(skill).test(run.text)) return true
  return run.skills.some(s => norm(s) === skill)
}

// Primary: the first route the reply recommends, or null when it names none.
export function firstRoute(run) {
  const started = run.skills.map(norm).find(s => s && s !== 'using-erfana' && ROUTES.includes(s))
  if (started) return started
  ANY_RE.lastIndex = 0
  const m = ANY_RE.exec(run.reply || '')
  return m ? (m[1] || m[2]).toLowerCase() : null
}

export function routesTo(run, skill) { return firstRoute(run) === skill }

// The line around the route (or the first mention), for the owner's audit.
export function hitContext(run, skill) {
  const src = run.reply || run.text
  let m
  if (skill) m = src.match(nameRe(skill))
  else { ANY_RE.lastIndex = 0; m = ANY_RE.exec(src) }
  if (!m) return run.skills.length ? `[skill tool: ${run.skills.join(', ')}]` : '(no route named)'
  const i = m.index
  const start = Math.max(src.lastIndexOf('\n', i) + 1, i - 200)
  const endNl = src.indexOf('\n', i)
  const end = Math.min(endNl < 0 ? src.length : endNl, i + 200)
  return src.slice(start, end).trim()
}

export function readRun(streamFile, finalText = '') {
  const s = fs.existsSync(streamFile) ? fs.readFileSync(streamFile, 'utf8') : ''
  return readStream(s, finalText)
}
