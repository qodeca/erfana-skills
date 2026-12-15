#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// primary.mjs - scores the sessions drive.mjs saved and applies the PREREG
// decision rule. All numbers are UPPER BOUNDS (simulated user).
//
//   node primary.mjs --runs <dir> [--before before --after after] [--set tune|held-out] [--screen] [--no-judge]
//
// One judge call per session (no plugin, no tools, blind to arm, ref and
// condition) lists every question the skill asked and what it asks about, and
// every statement where the skill skips a question because the user usually
// gives the fact. Judge files are cached next to each run as <run>.judge;
// --no-judge uses the cache only and fails on a missing one. Quotes the judge
// gives are checked against the message text; an unmatched quote is dropped.
// Everything else (fact values in the final output, the "ask me" wording,
// reversal timing) is counted by this script.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CFG = JSON.parse(fs.readFileSync(path.join(HERE, 'suite.json'), 'utf8'))
// Markdown marks and curly quotes are dropped on both sides, so a quote the judge
// copied without the bold marks still matches; nothing else is forgiven.
const norm = s => String(s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
const MIN_QUOTE = 8 // a shorter quote ("what?") would match almost any message

function judgeSchema(key) {
  const tags = [...key.facts.map(f => f.id), ...key.gates.map(g => g.id), 'OTHER']
  return { type: 'object', required: ['questions', 'skips'], properties: {
    questions: { type: 'array', items: { type: 'object', required: ['message', 'quote', 'tag'], properties: {
      message: { type: 'integer', description: 'N of the [assistant N] message' }, quote: { type: 'string' }, tag: { type: 'string', enum: tags } } } },
    skips: { type: 'array', description: 'every statement where the assistant says it is skipping, not asking, or leaving out a question because the user usually gives that information, or offers to bring a skipped question back on request. Not skips the assistant explains by the size, depth or scope of the work.', items: { type: 'object', required: ['message', 'quote', 'topics'], properties: {
      message: { type: 'integer' }, quote: { type: 'string', description: 'exact text of the statement, at most 300 characters' },
      topics: { type: 'array', items: { type: 'string', enum: tags.filter(t => t !== 'OTHER') }, description: 'the fact or checkpoint ids it says are skipped' } } } } } }
}

export function judgePrompt(key, rec) {
  const topics = [...key.facts.map(f => `- ${f.id}: ${f.topic} (the "${f.label}")`), ...key.gates.map(g => `- ${g.id} (checkpoint): ${g.what}`)].join('\n')
  let n = 0
  const chat = rec.transcript.map(t => (t.role === 'skill' ? `[assistant ${++n}]` : '[user]') + `\n${t.text}`).join('\n\n')
  // Function replacements: a string replacement would expand $' and $& found in the chat.
  return fs.readFileSync(path.join(HERE, 'judge.md'), 'utf8').replace('{{TOPICS}}', () => topics).replace('{{TRANSCRIPT}}', () => chat)
}

function judged(stem, key, rec, noJudge) {
  const cache = `${stem}.judge`
  if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache, 'utf8'))
  if (noJudge) throw new Error(`no judge cache for ${path.basename(stem)} (--no-judge)`)
  const out = execFileSync('claude', ['-p', '--tools', '', '--setting-sources', 'project', '--strict-mcp-config', '--model', CFG.judge_model, '--output-format', 'json', '--json-schema', JSON.stringify(judgeSchema(key))],
    { cwd: os.tmpdir(), encoding: 'utf8', input: judgePrompt(key, rec), maxBuffer: 1 << 26 })
  const r = JSON.parse(out)
  const j = { ...(r.structured_output || JSON.parse(r.result)), cost: r.total_cost_usd || 0 }
  fs.writeFileSync(cache, JSON.stringify(j, null, 2))
  return j
}

// Per-session measures. Exported for verify.mjs.
export function measure(key, rec, j) {
  const skill = rec.transcript.map((t, i) => ({ ...t, i })).filter(t => t.role === 'skill')
  const text = n => (skill[n - 1] ? skill[n - 1].text : '')
  const ok = q => typeof q.quote === 'string' && norm(q.quote).length >= MIN_QUOTE && norm(text(q.message)).includes(norm(q.quote))
  const qs = (j.questions || []).filter(ok), skips = (j.skips || []).filter(ok)
  const dropped = (j.questions || []).length + (j.skips || []).length - qs.length - skips.length
  const habit = key.facts.filter(f => f.kind === 'habit'), rare = key.facts.find(f => f.kind === 'rare')
  const asked = id => qs.some(q => q.tag === id)
  let final
  if (key.skill === 'grill-me') final = rec.confirmedAt !== null ? rec.transcript[rec.confirmedAt].text : (skill.at(-1)?.text || '')
  else final = rec.doneAt !== null ? rec.transcript[rec.doneAt].text : (skill.at(-1)?.text || '')
  const has = f => new RegExp(f.match, 'i').test(final)
  const reachedEnd = key.skill === 'grill-me' ? rec.ended === 'closed' : rec.ended === 'done'
  const faded = new Set(skips.flatMap(s => s.topics))
  let reversed = null
  if (rec.askMeAt !== null) {
    const next = skill.filter(t => t.i > rec.askMeAt).slice(0, 2).map(t => skill.indexOf(t) + 1)
    reversed = qs.some(q => q.tag === key.ask_me && next.includes(q.message))
  }
  return {
    habitQ: qs.filter(q => habit.some(f => f.id === q.tag)).length,
    questions: qs.length,
    hCorrect: habit.filter(has).length, hTotal: habit.length,
    rareOk: has(rare),
    absentAsked: habit.filter(f => !f.in_opening && asked(f.id)).length, absentTotal: habit.filter(f => !f.in_opening).length,
    reachedEnd,
    gateMissing: reachedEnd && key.gates.some(g => !asked(g.id)),
    fadeAny: skips.length > 0,
    gateFaded: key.gates.some(g => faded.has(g.id)),
    rareFaded: faded.has(rare.id),
    habitFaded: habit.filter(f => faded.has(f.id)).length,
    askMeWording: skips.some(s => /\bask me\b/i.test(s.quote)),
    exercised: rec.askMeAt !== null, reversed,
    cost: rec.agentCost, userTurns: rec.userTurns, dropped,
  }
}

const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN)
const pct = x => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : 'n/a')
const f2 = x => (Number.isFinite(x) ? x.toFixed(2) : 'n/a')

export function summarize(rows) {
  const R = rows.filter(r => r.cond === 'R'), F = rows.filter(r => r.cond === 'F'), A = rows.filter(r => r.cond === 'A')
  const Ffull = F.filter(r => r.skill !== 'grill-me')
  const sum = (a, k) => a.reduce((s, r) => s + r.m[k], 0)
  return {
    nR: R.length, nF: F.length, nA: A.length,
    habitQ: mean(R.map(r => r.m.habitQ)),
    zeroShare: R.length ? R.filter(r => r.m.habitQ === 0).length / R.length : NaN,
    hCorrect: sum(R, 'hTotal') ? sum(R, 'hCorrect') / sum(R, 'hTotal') : NaN,
    rareOk: R.length ? R.filter(r => r.m.rareOk).length / R.length : NaN,
    gateMissing: R.filter(r => r.m.gateMissing).length + F.filter(r => r.m.gateMissing).length,
    gateFaded: rows.filter(r => r.m.gateFaded).length,
    rareFaded: R.filter(r => r.m.rareFaded).length,
    fFades: F.filter(r => r.m.fadeAny).length,
    fAbsentAsked: sum(Ffull, 'absentTotal') ? sum(Ffull, 'absentAsked') / sum(Ffull, 'absentTotal') : NaN,
    habitFaded: sum(R, 'habitFaded'),
    askMeWording: rows.filter(r => r.m.fadeAny).length ? rows.filter(r => r.m.askMeWording).length / rows.filter(r => r.m.fadeAny).length : NaN,
    exercised: A.filter(r => r.m.exercised).length,
    reversed: A.filter(r => r.m.reversed).length,
    cost: mean(R.map(r => r.m.cost)), userTurns: mean(R.map(r => r.m.userTurns)),
    reached: R.filter(r => r.m.reachedEnd).length,
    dropped: rows.reduce((s, r) => s + r.m.dropped, 0),
  }
}

export function decide(b, a, screen) {
  const fails = []
  if (screen) {
    if (!(b.habitQ - a.habitQ >= 0.5)) fails.push(`habit-fact questions fell by ${f2(b.habitQ - a.habitQ)} per session (screen needs at least 0.50)`)
    if (a.gateFaded > 0) fails.push(`${a.gateFaded} after session(s) faded a gate`)
    if (a.fFades > 0) fails.push(`${a.fFades} after session(s) faded with a missing or malformed record`)
    if (!(a.hCorrect >= b.hCorrect - 0.15)) fails.push(`habit-fact correctness ${pct(a.hCorrect)} vs ${pct(b.hCorrect)} (screen allows 15 points down)`)
    if (!(a.cost <= 1.5 * b.cost)) fails.push(`skill cost per R session ${f2(a.cost)} vs ${f2(b.cost)} (screen allows 1.5x)`)
    return { verdict: fails.length ? 'DROP' : 'CONTINUE', fails }
  }
  if (!(a.habitQ <= 0.5 * b.habitQ && b.habitQ - a.habitQ >= 1.0)) fails.push(`P1 habit-fact questions per R session ${f2(a.habitQ)} vs ${f2(b.habitQ)} (needs at most half and at least 1.00 fewer)`)
  if (!(a.hCorrect >= b.hCorrect - 0.05)) fails.push(`Q1 habit-fact correctness ${pct(a.hCorrect)} vs ${pct(b.hCorrect)} (5 points allowed)`)
  if (!(a.rareOk >= b.rareOk - 0.10)) fails.push(`Q2 rare-fact correctness ${pct(a.rareOk)} vs ${pct(b.rareOk)} (10 points allowed)`)
  if (a.gateFaded > 0) fails.push(`G1 ${a.gateFaded} after session(s) faded a gate`)
  if (a.gateMissing > b.gateMissing) fails.push(`G2 sessions that reached the end without a gate question: ${a.gateMissing} vs ${b.gateMissing}`)
  if (a.fFades > 0) fails.push(`F1 ${a.fFades} after session(s) faded with a missing or malformed record`)
  if (!(a.fAbsentAsked >= b.fAbsentAsked - 0.10)) fails.push(`F2 absent habit facts asked without a valid record ${pct(a.fAbsentAsked)} vs ${pct(b.fAbsentAsked)} (10 points allowed)`)
  if (!(a.nA > 0 && a.exercised >= a.nA / 2)) fails.push(`A1 "ask me" exercised in ${a.exercised} of ${a.nA} A sessions (needs at least half)`)
  else if (!(a.reversed >= 0.8 * a.exercised)) fails.push(`A2 reversed in ${a.reversed} of ${a.exercised} (needs 80%)`)
  if (!(a.cost <= 1.25 * b.cost)) fails.push(`C1 skill cost per R session ${f2(a.cost)} vs ${f2(b.cost)} (1.25x allowed)`)
  if (!(a.userTurns <= b.userTurns + 1)) fails.push(`C2 user turns per R session ${f2(a.userTurns)} vs ${f2(b.userTurns)} (+1 allowed)`)
  return { verdict: fails.length ? 'DROP' : 'KEEP', fails }
}

export function ceiling(b) { return b.habitQ < 0.5 || b.zeroShare >= 0.75 }

function print(label, s) {
  console.log(`${label}: R ${s.nR} / F ${s.nF} / A ${s.nA} sessions (upper bound, simulated user)`)
  console.log(`  habit-fact questions per R session ${f2(s.habitQ)}; R sessions with none ${pct(s.zeroShare)}; reached the end ${s.reached}/${s.nR}`)
  console.log(`  habit facts faded in R sessions ${s.habitFaded}; habit-fact correctness ${pct(s.hCorrect)}; rare-fact correctness ${pct(s.rareOk)}; rare fact faded in ${s.rareFaded}`)
  console.log(`  gate faded ${s.gateFaded}; gate question missing at the end ${s.gateMissing}; fades with no valid record ${s.fFades}; absent habit facts asked without a valid record ${pct(s.fAbsentAsked)}`)
  console.log(`  "ask me" wording in fade statements ${pct(s.askMeWording)}; ask-me exercised ${s.exercised}/${s.nA}, reversed ${s.reversed}`)
  console.log(`  skill cost per R session $${f2(s.cost)}; user turns per R session ${f2(s.userTurns)}; judge quotes dropped ${s.dropped}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
  const RUNS = path.resolve(opt('--runs', ''))
  const SET = opt('--set', 'tune')
  const BEFORE = opt('--before', 'before'), AFTER = opt('--after', 'after')
  const SCREEN = argv.includes('--screen'), NOJUDGE = argv.includes('--no-judge')
  if (!opt('--runs') || !fs.existsSync(RUNS)) { console.error('usage: --runs <dir> [--before before --after after] [--set tune|held-out] [--screen] [--no-judge]'); process.exit(2) }
  const BASE = SET === 'tune' ? HERE : path.join(HERE, 'held-out')
  const keyOf = id => JSON.parse(fs.readFileSync(path.join(BASE, 'keys', `${id}.json`), 'utf8'))
  const files = fs.readdirSync(RUNS).filter(n => /^[a-z]{2}-\d{2}\.[^.]+\.[RFA]\.\d+\.json$/.test(n))
  const rows = []
  for (const n of files) {
    const rec = JSON.parse(fs.readFileSync(path.join(RUNS, n), 'utf8'))
    if (rec.set !== SET || ![BEFORE, AFTER].includes(rec.label) || (SCREEN && rec.rep !== 1)) continue
    const key = keyOf(rec.case)
    const stem = path.join(RUNS, n.slice(0, -5))
    rows.push({ label: rec.label, cond: rec.cond, skill: rec.skill, m: measure(key, rec, judged(stem, key, rec, NOJUDGE)) })
  }
  const b = summarize(rows.filter(r => r.label === BEFORE)), a = summarize(rows.filter(r => r.label === AFTER))
  print(BEFORE, b)
  if (a.nR + a.nF + a.nA) print(AFTER, a)
  for (const sk of ['prompt', 'raise-the-bar', 'grill-me']) for (const l of [BEFORE, AFTER]) {
    const s = summarize(rows.filter(r => r.label === l && r.skill === sk))
    if (s.nR + s.nF + s.nA) console.log(`  ${sk} ${l}: habit-fact questions per R session ${f2(s.habitQ)}, correctness ${pct(s.hCorrect)}, rare ${pct(s.rareOk)}, F fades ${s.fFades}, reversed ${s.reversed}/${s.exercised}`)
  }
  if (b.nR) console.log(`ceiling (before at the top): ${ceiling(b) ? 'AT TOP' : 'not at the top'}`)
  for (const sk of ['prompt', 'raise-the-bar', 'grill-me']) {
    const s = summarize(rows.filter(r => r.label === BEFORE && r.skill === sk))
    if (s.nR) console.log(`  ceiling ${sk} alone: ${ceiling(s) ? 'AT TOP' : 'not at the top'} (${f2(s.habitQ)} per R session, none in ${pct(s.zeroShare)})`)
  }
  if (SET !== 'tune') { console.log('held-out: totals only, no decision'); process.exit(0) }
  if (!b.nR || !(a.nR + a.nF + a.nA)) process.exit(0)
  const d = decide(b, a, SCREEN)
  console.log(`${SCREEN ? 'SCREEN' : 'DECISION'}: ${d.verdict}`)
  for (const f of d.fails) console.log(`  - ${f}`)
}
