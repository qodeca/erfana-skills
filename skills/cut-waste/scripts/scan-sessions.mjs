#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// scan-sessions.mjs - streams one project's Claude Code session logs and counts
// where tokens and time went. Each log is read by scan-log.mjs. Nothing from a
// message, a tool input, or a tool output is written anywhere: the output holds
// numbers, session ids, tool names, agent type names, the Claude Code version,
// session times, and the labels from the patterns file. Node standard library
// only.
//
// Exit codes: 0 scanned; 1 no session logs for this project; 2 bad input (an
// argument, the patterns file, the compare file, or an output path); 3 logs
// found, but --since or --exclude left none; 4 a log or an output file could
// not be read or written, or the scan failed. stdout carries a short summary,
// stderr one "cut-waste:" line on failure, and --out / --md the full report.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { InputError, PLAIN_LABEL, emptyStat, loadPatterns, newMap, scanFile, totalTokens, weightedTokens } from './scan-log.mjs'

export { loadPatterns, totalTokens, weightedTokens }

const LOW_DATA_SESSIONS = 5
// The habit record covers the user's last five sessions.
const HABIT_WINDOW = 5
const RESAMPLES = 2000
const SESSION_ID = /^[A-Za-z0-9-]{1,64}$/
const SINCE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/
const USAGE = `Usage: node scan-sessions.mjs (--project-dir <dir> | --cwd <path>)
  [--patterns <file.json>] [--since <ISO date or time with Z>] [--exclude <session id>]...
  [--compare <previous.json>] [--target <metric>]... [--out <file.json>] [--md <file.md>]
  [--habits <file.json>]
--since keeps sessions that started at or after the given time.
--target names a compared metric that a change targets; the other top signals are controls.
--habits writes, per facts label, in how many of the last 5 sessions the user gave it.
Exit codes: 0 scanned, 1 no logs, 2 bad input, 3 filters left no sessions, 4 read, write, or scan failure.
`

class ExitError extends Error {
  constructor(code, message) { super(message); this.code = code }
}

export function slugFor(cwd) {
  return path.resolve(cwd).replace(/[^A-Za-z0-9]/g, '-')
}

export function defaultProjectDir(cwd) {
  const root = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')
  return path.join(root, 'projects', slugFor(cwd))
}

export function parseArgs(argv) {
  const opts = { exclude: [], target: [] }
  const repeatable = new Set(['--exclude', '--target'])
  const takesValue = new Set(['--project-dir', '--cwd', '--patterns', '--since', '--exclude', '--compare', '--target', '--out', '--md', '--habits'])
  const given = new Set()
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i]
    if (flag === '--help' || flag === '-h') return { help: true }
    if (!takesValue.has(flag)) throw new InputError(`unknown argument: ${String(flag).slice(0, 40)}`)
    if (!repeatable.has(flag) && given.has(flag)) throw new InputError(`${flag} was given twice`)
    given.add(flag)
    const value = argv[i + 1]
    if (value === undefined || value.startsWith('--')) throw new InputError(`${flag} needs a value`)
    i++
    if (repeatable.has(flag)) opts[flag.slice(2)].push(value)
    else opts[flag.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value
  }
  if (!opts.projectDir && !opts.cwd) throw new InputError('pass --project-dir or --cwd')
  if (opts.target.length && !opts.compare) throw new InputError('--target needs --compare')
  // A time with no zone would be read as local time and shift the cut-off.
  if (opts.since !== undefined && (!SINCE.test(opts.since) || Number.isNaN(Date.parse(opts.since)))) {
    throw new InputError('--since needs a date (2026-11-19) or a UTC time with Z or an offset (2026-11-19T14:30Z)')
  }
  return opts
}

function mergeMap(into, from) {
  for (const [k, v] of Object.entries(from)) {
    into[k] ??= emptyStat()
    for (const f of Object.keys(v)) into[k][f] += v[f]
  }
}

function round(n, d = 1) {
  const m = 10 ** d
  return Math.round(n * m) / m
}

// Counted across the main log and every subagent log of a session.
const SUMMED = ['toolErrors', 'repeatErrors', 'compactions', 'repeatReads', 'repeatReadTokens', 'repeatReadWeighted', 'repeatCommands', 'repeatCommandTokens', 'repeatCommandWeighted', 'unparsed']

async function scanSession(dir, id, patterns) {
  const main = await scanFile(path.join(dir, `${id}.jsonl`), patterns)
  const seen = { ...main.seen, agentType: false }
  const subDir = path.join(dir, id, 'subagents')
  const subagents = { runs: 0, tokens: 0, weightedTokens: 0, byType: newMap() }
  const tools = newMap()
  const labels = newMap()
  mergeMap(tools, main.tools)
  mergeMap(labels, main.labels)
  const sums = Object.fromEntries(SUMMED.map(k => [k, main[k]]))
  if (fs.existsSync(subDir)) {
    for (const f of fs.readdirSync(subDir).filter(n => n.endsWith('.jsonl')).sort()) {
      const sub = await scanFile(path.join(subDir, f), patterns)
      for (const [k, v] of Object.entries(sub.seen)) if (v) seen[k] = true
      let type = 'unknown'
      try {
        const meta = JSON.parse(fs.readFileSync(path.join(subDir, f.replace(/\.jsonl$/, '.meta.json')), 'utf8'))
        if (typeof meta.agentType === 'string' && PLAIN_LABEL.test(meta.agentType)) { type = meta.agentType; seen.agentType = true }
      } catch { /* no meta file: type stays unknown */ }
      const t = totalTokens(sub.tokens)
      const w = weightedTokens(sub.tokens)
      subagents.runs++
      subagents.tokens += t
      subagents.weightedTokens += w
      const byType = (subagents.byType[type] ??= { runs: 0, tokens: 0, weightedTokens: 0, toolCalls: 0, editCalls: 0 })
      byType.runs++
      byType.tokens += t
      byType.weightedTokens += w
      byType.toolCalls += sub.toolCalls
      byType.editCalls += sub.editCalls
      mergeMap(tools, sub.tools)
      mergeMap(labels, sub.labels)
      for (const k of SUMMED) sums[k] += sub[k]
    }
  }
  const { unparsed, ...counted } = sums
  const session = {
    id,
    start: main.first ? new Date(main.first).toISOString() : null,
    end: main.last ? new Date(main.last).toISOString() : null,
    version: main.version,
    wallMinutes: main.first ? round((main.last - main.first) / 60000) : 0,
    activeMinutes: round(main.activeMs / 60000),
    turns: main.turns,
    tokens: main.tokens,
    mainTokens: totalTokens(main.tokens),
    mainWeightedTokens: weightedTokens(main.tokens),
    subagents,
    agentCalls: main.agentCalls,
    askRounds: main.askRounds,
    askMinutes: round(main.askMinutes),
    goalChecks: main.goalChecks,
    goalUnmet: main.goalUnmet,
    ...counted,
    unparsedLines: unparsed,
    // Facts come from the main log only: a subagent's prompt is not the user.
    factsGiven: [...main.facts].sort(),
    tools,
    labels,
  }
  return { session, seen }
}

// Each signal carries weighted tokens, minutes, or only a count. The report
// ranks tokens and minutes in separate tables, because the units do not compare.
// The basis says whether its tokens come from billed usage or a size estimate.
function signalsFor(sessions) {
  const s = new Map()
  const add = (name, basis, weighted, minutes, count) => {
    const cur = s.get(name) || { signal: name, basis, weightedTokens: 0, minutes: 0, count: 0 }
    cur.weightedTokens += weighted; cur.minutes += minutes; cur.count += count
    s.set(name, cur)
  }
  for (const x of sessions) {
    add('subagent runs', 'usage', x.subagents.weightedTokens, 0, x.subagents.runs)
    add('re-reads with no edit between', 'estimate', x.repeatReadWeighted, 0, x.repeatReads)
    add('command reruns with no edit between', 'estimate', x.repeatCommandWeighted, 0, x.repeatCommands)
    add('owner question rounds (minutes include user time)', 'none', 0, x.askMinutes, x.askRounds)
    add('goal checks not met', 'none', 0, 0, x.goalUnmet)
    add('context compactions', 'none', 0, 0, x.compactions)
    add('repeated tool errors', 'none', 0, 0, x.repeatErrors)
    for (const [l, v] of Object.entries(x.labels)) add(`pattern: ${l}`, 'estimate', v.weightedTokens, v.minutes, v.count)
  }
  return [...s.values()]
    .map(v => ({ ...v, minutes: round(v.minutes) }))
    .sort((a, b) => b.weightedTokens - a.weightedTokens || b.minutes - a.minutes || b.count - a.count)
}

const PER_SESSION = ['mainWeightedTokens', 'askMinutes', 'activeMinutes', 'askRounds', 'compactions', 'goalUnmet', 'repeatReads', 'repeatReadWeighted', 'repeatCommands', 'repeatCommandWeighted', 'toolErrors', 'repeatErrors']
const LABEL_FIELDS = [['count', 'runs'], ['weightedTokens', 'weighted tokens'], ['minutes', 'minutes']]

const labelSet = report => new Set(report.patternLabels ?? report.sessions.flatMap(s => Object.keys(s.labels || {})))

// One value per session for every compared metric, so the comparison can
// resample sessions rather than trust two averages.
function perSession(report, shared) {
  const keys = [...PER_SESSION, 'subagentRuns', 'subagentWeightedTokens']
  for (const l of shared) for (const [, suffix] of LABEL_FIELDS) keys.push(`pattern: ${l} ${suffix}`)
  const out = Object.fromEntries(keys.map(k => [k, []]))
  for (const s of report.sessions) {
    for (const k of PER_SESSION) out[k].push(s[k] || 0)
    out.subagentRuns.push(s.subagents.runs || 0)
    out.subagentWeightedTokens.push(s.subagents.weightedTokens || 0)
    for (const l of shared) {
      const v = (s.labels || {})[l] || {}
      for (const [field, suffix] of LABEL_FIELDS) out[`pattern: ${l} ${suffix}`].push(v[field] || 0)
    }
  }
  return out
}

const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

// A fixed seed keeps the interval the same on every run of the same reports.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// A 95% interval for the change in the per-session average, from resampling
// whole sessions on each side. Null with fewer than two sessions on a side.
export function bootstrap(before, after, resamples = RESAMPLES) {
  if (before.length < 2 || after.length < 2) return null
  const rand = seeded(1)
  const draw = xs => { let t = 0; for (let i = 0; i < xs.length; i++) t += xs[Math.floor(rand() * xs.length)]; return t / xs.length }
  const diffs = []
  for (let i = 0; i < resamples; i++) diffs.push(draw(after) - draw(before))
  diffs.sort((a, b) => a - b)
  return [diffs[Math.floor(0.025 * (resamples - 1))], diffs[Math.ceil(0.975 * (resamples - 1))]]
}

// The metric each ranked signal is compared on. Owner questions are judged by
// their count, since their minutes include the user's own time.
const SIGNAL_METRIC = {
  'subagent runs': 'subagentWeightedTokens',
  're-reads with no edit between': 'repeatReadWeighted',
  'command reruns with no edit between': 'repeatCommandWeighted',
  'owner question rounds (minutes include user time)': 'askRounds',
  'goal checks not met': 'goalUnmet',
  'context compactions': 'compactions',
  'repeated tool errors': 'repeatErrors',
}

// The top five of each ranked table of the earlier run, as metric names. Top
// signals tend to fall on their own (regression to the mean), so the untargeted
// ones show how much a targeted signal would have fallen with no change at all.
function topMetrics(report) {
  const signals = Array.isArray(report.signals) ? report.signals : []
  const ok = s => s && typeof s.signal === 'string' && [s.weightedTokens, s.minutes, s.count].every(Number.isFinite)
  const list = signals.filter(ok)
  const metricOf = (s, suffix) => SIGNAL_METRIC[s.signal] ?? (s.signal.startsWith('pattern: ') ? `${s.signal} ${suffix}` : null)
  const top = (xs, by) => [...xs].sort((a, b) => b[by] - a[by]).slice(0, 5)
  return new Set([
    ...top(list.filter(s => s.weightedTokens > 0), 'weightedTokens').map(s => metricOf(s, 'weighted tokens')),
    ...top(list.filter(s => s.minutes > 0), 'minutes').map(s => metricOf(s, 'minutes')),
    ...top(list.filter(s => !s.weightedTokens && !s.minutes && s.count > 0), 'count').map(s => metricOf(s, 'runs')),
  ].filter(Boolean))
}

const median = xs => { const a = [...xs].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2 }

// Averages per session, with the session count on each side and a 95% interval
// for each change: an interval that covers zero is "within noise". A pattern
// label is compared only when both runs used it, so a renamed or dropped label
// does not show as a measured drop. A targeted metric is credited only when it
// fell beyond noise and by more than the median change of the controls – the
// untargeted top signals of the earlier run.
export function compare(previous, current, targets = []) {
  const before = labelSet(previous)
  const after = labelSet(current)
  const shared = new Set([...before].filter(l => after.has(l)))
  const a = perSession(previous, shared)
  const b = perSession(current, shared)
  const unknown = targets.filter(t => !(t in b))
  if (unknown.length) throw new InputError(`--target names no compared metric: ${unknown.join(', ')}; use a metric name from the comparison without "per session"`)
  const top = topMetrics(previous)
  const rel = (x, y) => (x === 0 ? null : (y - x) / x)
  const rows = Object.keys(b).map(k => {
    const x = mean(a[k])
    const y = mean(b[k])
    const change = x === 0 && y === 0 ? 'no change' : x === 0 ? 'new' : `${round(((y - x) / x) * 100, 0)}%`
    const ci = bootstrap(a[k], b[k])
    const verdict = !ci ? 'too few sessions' : ci[0] <= 0 && ci[1] >= 0 ? 'within noise' : ci[1] < 0 ? 'down' : 'up'
    const role = targets.includes(k) ? 'target' : top.has(k) ? 'control' : null
    return { metric: `${k} per session`, key: k, before: round(x), after: round(y), change, low: ci && round(ci[0]), high: ci && round(ci[1]), verdict, role, rel: rel(x, y) }
  })
  const controls = rows.filter(r => r.role === 'control' && r.rel !== null)
  const controlChange = controls.length ? median(controls.map(r => r.rel)) : null
  for (const r of rows) {
    if (r.role === 'target') r.credited = r.verdict === 'down' && (controlChange === null || r.rel < controlChange)
    delete r.rel
    delete r.key
  }
  return {
    sessionsBefore: previous.sessions.length,
    sessionsAfter: current.sessions.length,
    since: current.since ?? null,
    labelsNotCompared: [...new Set([...before, ...after])].filter(l => !shared.has(l)).sort(),
    controls: controls.length,
    controlChange: controlChange === null ? null : `${round(controlChange * 100, 0)}%`,
    rows,
  }
}

// Per facts label, in how many of the user's last five sessions it was given.
// Labels and counts only, dated and with the sessions it rests on.
export function habits(report) {
  const last = report.sessions.filter(s => s.start).sort((x, y) => Date.parse(x.start) - Date.parse(y.start)).slice(-HABIT_WINDOW)
  const facts = newMap()
  for (const l of report.factLabels || []) facts[l] = { given: last.filter(s => (s.factsGiven || []).includes(l)).length, of: last.length }
  return { generatedAt: report.generatedAt, source: 'erfana cut-waste scan-sessions.mjs', sessions: last.map(s => s.id), facts }
}

// The compare file is checked before use, because its labels and numbers go
// into the new report.
function readCompare(file) {
  let prev
  try { prev = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { throw new InputError(`could not read the compare file (${e.code || e.name})`) }
  const bad = new InputError('the compare file is not a report from this script')
  const finite = v => v === undefined || Number.isFinite(v)
  if (!prev || !Array.isArray(prev.sessions)) throw bad
  if (prev.patternLabels !== undefined && !(Array.isArray(prev.patternLabels) && prev.patternLabels.every(l => typeof l === 'string' && PLAIN_LABEL.test(l)))) throw bad
  for (const s of prev.sessions) {
    if (!s || typeof s !== 'object' || !s.subagents || !finite(s.subagents.runs) || !finite(s.subagents.weightedTokens)) throw bad
    if (!PER_SESSION.every(k => finite(s[k]))) throw bad
    for (const [l, v] of Object.entries(s.labels || {})) {
      if (!PLAIN_LABEL.test(l) || !v || !LABEL_FIELDS.every(([f]) => finite(v[f]))) throw bad
    }
  }
  return prev
}

export async function scan(opts) {
  const dir = opts.projectDir || defaultProjectDir(opts.cwd)
  // Inputs are checked first, so a bad one fails fast and is not blamed on a log.
  const patterns = loadPatterns(opts.patterns)
  const previous = opts.compare ? readCompare(opts.compare) : null
  if (!fs.existsSync(dir)) return { dir, total: 0, report: null }
  const ids = fs.readdirSync(dir).filter(n => n.endsWith('.jsonl')).map(n => n.slice(0, -6)).sort()
  const since = opts.since ? Date.parse(opts.since) : null
  const sessions = []
  const unreadable = []
  const seen = { usage: false, timestamp: false, turnDuration: false, agentType: false }
  let oddNames = 0
  for (const id of ids) {
    if (!SESSION_ID.test(id)) { oddNames++; continue }
    if (opts.exclude.includes(id)) continue
    const file = path.join(dir, `${id}.jsonl`)
    // A log last written before --since also started before it, so skip it unread.
    if (since !== null) {
      try { if (fs.statSync(file).mtimeMs < since) continue } catch { /* read below, and report it there */ }
    }
    let r
    try { r = await scanSession(dir, id, patterns) } catch { unreadable.push(id); continue }
    // A session that started before --since had work from before the change.
    if (since !== null && (!r.session.start || Date.parse(r.session.start) < since)) continue
    sessions.push(r.session)
    for (const [k, v] of Object.entries(r.seen)) if (v) seen[k] = true
  }
  // Fields are judged on the kept sessions only, so an old session that has a
  // field does not hide that the newer ones lack it.
  const missing = []
  if (!seen.usage) missing.push('message.usage (token counts)')
  if (!seen.timestamp) missing.push('timestamp (session and tool times)')
  if (!seen.turnDuration) missing.push('system turn_duration (active minutes)')
  if (!seen.agentType && sessions.some(s => s.subagents.runs)) missing.push('subagent meta agentType (agent names)')
  const report = {
    generatedAt: new Date().toISOString(),
    since: opts.since || null,
    sessionCount: sessions.length,
    lowData: sessions.length < LOW_DATA_SESSIONS,
    missing,
    unreadable,
    oddNames,
    unparsedLines: sessions.reduce((a, s) => a + s.unparsedLines, 0),
    patternLabels: [...patterns.commands, ...patterns.tools].map(p => p.label),
    factLabels: patterns.facts.map(p => p.label),
    signals: signalsFor(sessions),
    sessions,
  }
  if (previous) report.comparison = compare(previous, report, opts.target)
  return { dir, total: ids.length, report }
}

const fmt = n => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n))

export function toMarkdown(report) {
  const lines = [`# Session waste report`, '', `Generated ${report.generatedAt}. Sessions: ${report.sessionCount}${report.since ? ` since ${report.since}` : ''}.`]
  if (report.lowData) lines.push('', `**Low data:** fewer than ${LOW_DATA_SESSIONS} sessions, so the ranking is a hint, not a measurement.`)
  if (report.missing.length) lines.push('', `**Field not found:** ${report.missing.join('; ')}. The numbers that depend on it are not zero; they are unknown.`)
  if (report.unreadable.length) lines.push('', `**Not read:** ${report.unreadable.length} session logs could not be read and are left out: ${report.unreadable.join(', ')}.`)
  if (report.oddNames) lines.push('', `**Skipped:** ${report.oddNames} log files whose names are not session ids.`)
  if (report.unparsedLines) lines.push('', `**Broken lines:** ${report.unparsedLines} lines could not be parsed and were skipped.`)
  lines.push('', 'Weighted tokens price each token against one new input token (cache read 0.1, cache write 1.25, output 5). The basis "usage" means billed numbers from the log; "estimate" means a result-size estimate: written once into context, then re-read on each later reply until a compaction or the end of the log. Ranks across the two bases are a guide only. Minutes and counts do not compare with tokens, so each has its own table.')
  lines.push('', '## Ranked by weighted tokens', '', '| Signal | Basis | Weighted tokens | Count |', '|---|---|---:|---:|')
  for (const s of report.signals.filter(x => x.weightedTokens > 0)) lines.push(`| ${s.signal} | ${s.basis} | ${fmt(s.weightedTokens)} | ${fmt(s.count)} |`)
  lines.push('', '## Ranked by minutes', '', '| Signal | Minutes | Count |', '|---|---:|---:|')
  for (const s of report.signals.filter(x => x.minutes > 0).sort((a, b) => b.minutes - a.minutes)) lines.push(`| ${s.signal} | ${fmt(s.minutes)} | ${fmt(s.count)} |`)
  lines.push('', '## Counts only', '', '| Signal | Count |', '|---|---:|')
  for (const s of report.signals.filter(x => !x.weightedTokens && !x.minutes).sort((a, b) => b.count - a.count)) lines.push(`| ${s.signal} | ${fmt(s.count)} |`)
  const byType = newMap()
  for (const x of report.sessions) {
    for (const [t, v] of Object.entries(x.subagents.byType)) {
      byType[t] ??= { runs: 0, weightedTokens: 0, toolCalls: 0, editCalls: 0 }
      for (const f of Object.keys(byType[t])) byType[t][f] += v[f] || 0
    }
  }
  if (Object.keys(byType).length) {
    lines.push('', '## Subagents by type', '', 'A type with few tool calls and few edits per run did work the main conversation could have done. These tokens are already in "subagent runs" above, and subagent results also count in the pattern and repeat rows, so the rows overlap and do not add up.', '', '| Type | Runs | Weighted tokens | Tool calls per run | Edits per run |', '|---|---:|---:|---:|---:|')
    for (const [t, v] of Object.entries(byType).sort((a, b) => b[1].weightedTokens - a[1].weightedTokens)) {
      lines.push(`| ${t} | ${v.runs} | ${fmt(v.weightedTokens)} | ${fmt(round(v.toolCalls / v.runs))} | ${fmt(round(v.editCalls / v.runs))} |`)
    }
  }
  lines.push('', '## Per session', '', '| Session | Start | Active min | Main tokens (weighted) | Subagents | Subagent tokens (weighted) | Questions | Compactions | Goal not met | Re-reads | Reruns |', '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
  for (const s of report.sessions) {
    lines.push(`| ${s.id.slice(0, 8)} | ${(s.start || '').slice(0, 10)} | ${fmt(s.activeMinutes)} | ${fmt(s.mainWeightedTokens)} | ${s.subagents.runs} | ${fmt(s.subagents.weightedTokens)} | ${s.askRounds} | ${s.compactions} | ${s.goalUnmet} | ${s.repeatReads} | ${s.repeatCommands} |`)
  }
  if (report.comparison) {
    const c = report.comparison
    lines.push('', '## Compared with the last run', '', `Sessions: ${c.sessionsBefore} before, ${c.sessionsAfter} after${c.since ? ` (started since ${c.since})` : ''}.`)
    if (c.labelsNotCompared.length) lines.push('', `Pattern labels used in only one run, so not compared: ${c.labelsNotCompared.join(', ')}.`)
    lines.push('', `Controls: ${c.controls} untargeted top signals of the last run${c.controlChange === null ? '' : `, median change ${c.controlChange}`}. Top signals tend to fall on their own, so a target is credited only when its interval lies below zero and it fell more than the controls. An interval that covers zero is within noise.`)
    lines.push('', '| Metric | Before | After | Change | 95% interval | Verdict | Role |', '|---|---:|---:|---:|---|---|---|')
    for (const r of c.rows) {
      const ci = r.low === null ? 'n/a' : `${fmt(r.low)} to ${fmt(r.high)}`
      const role = r.role === 'target' ? `target, ${r.credited ? 'credited' : 'not credited'}` : r.role ?? ''
      lines.push(`| ${r.metric} | ${fmt(r.before)} | ${fmt(r.after)} | ${r.change} | ${ci} | ${r.verdict} | ${role} |`)
    }
  }
  return lines.join('\n') + '\n'
}

// Refuses to write through a link, which could send the report outside the
// project, and creates the folder the report goes into.
function writeOut(file, text) {
  const target = path.resolve(file)
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true })
  } catch (e) { throw new ExitError(4, `could not create the folder for ${file} (${e.code || e.name})`) }
  const linked = p => { try { return !fs.lstatSync(p).isFile() } catch { return false } }
  if (fs.lstatSync(path.dirname(target)).isSymbolicLink() || linked(target)) throw new InputError(`${file} is a link or not a plain file; pass a plain file path`)
  try { fs.writeFileSync(target, text) } catch (e) { throw new ExitError(4, `could not write ${file} (${e.code || e.name})`) }
}

async function main() {
  try {
    const opts = parseArgs(process.argv.slice(2))
    if (opts.help) { process.stdout.write(USAGE); return }
    const { dir, total, report } = await scan(opts)
    if (total === 0) throw new ExitError(1, `no Claude Code session logs found in ${dir}`)
    if (report.sessionCount === 0 && report.unreadable.length) throw new ExitError(4, `${report.unreadable.length} session logs in ${dir} could not be read, and no other session is left`)
    if (report.sessionCount === 0) throw new ExitError(3, `${total} session logs found in ${dir}, but --since or --exclude left none`)
    if (opts.out) writeOut(opts.out, JSON.stringify(report, null, 2) + '\n')
    if (opts.md) writeOut(opts.md, toMarkdown(report))
    if (opts.habits) writeOut(opts.habits, JSON.stringify(habits(report), null, 2) + '\n')
    const byTokens = report.signals.filter(s => s.weightedTokens > 0).slice(0, 5).map(s => `  ${s.signal}: ${fmt(s.weightedTokens)} weighted tokens (${s.basis}), ${fmt(s.count)}x`)
    const byMinutes = report.signals.filter(s => s.minutes > 0).sort((a, b) => b.minutes - a.minutes).slice(0, 5).map(s => `  ${s.signal}: ${fmt(s.minutes)} min, ${fmt(s.count)}x`)
    const notes = [`missing fields: ${report.missing.length ? report.missing.join('; ') : 'none'}`]
    if (report.unreadable.length) notes.push(`not read: ${report.unreadable.join(', ')}`)
    if (report.unparsedLines) notes.push(`broken lines skipped: ${report.unparsedLines}`)
    process.stdout.write([`sessions: ${report.sessionCount}${report.lowData ? ' (low data)' : ''}`, ...notes, 'top by weighted tokens:', ...byTokens, 'top by minutes:', ...byMinutes].join('\n') + '\n')
  } catch (e) {
    // Messages are fixed text, checked labels, and paths the caller passed;
    // an unexpected error names only its kind, so no log content is echoed.
    const known = e instanceof ExitError || e instanceof InputError
    process.stderr.write(`cut-waste: ${known ? e.message : `the scan failed (${e.name}); no report was written`}\n`)
    // exitCode, not exit(), so the message is not cut off when stderr is a pipe.
    process.exitCode = e instanceof ExitError ? e.code : e instanceof InputError ? 2 : 4
  }
}

const self = fileURLToPath(import.meta.url)
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main()
