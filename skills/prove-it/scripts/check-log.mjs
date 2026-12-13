#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// check-log.mjs - compares a proof table with what the host really recorded.
//
//   node check-log.mjs (--session <id> | --mark <text> | --log <file>) [--report <draft.md>] [--root <project folder>]
//
// An agent can write that it ran a command it never ran, quote output it never
// saw, or show a result from before the last change. The host's session log
// records every command and result, so this script needs no one's word for it.
//
// Part 1 (with --report) checks each command and each "quoted text" in the
// Proof column against the log. Part 2 lists events that a closing message
// tends to leave out. Both are leads to look at, not verdicts. It reads one
// log, sends nothing anywhere, and writes no file. It cannot see figures outside
// quotes, files a shell command changed on Qwen Code (it warns instead), or
// whether a command was the right one. Exit: 0 done, 1 a receipt needs a look,
// 2 bad input or no log.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { pathToFileURL } from 'node:url'

const SHELL = new Set(['Bash', 'PowerShell', 'run_shell_command'])
const READ = new Set(['Read', 'read_file'])
const EDIT = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'edit', 'write_file', 'replace'])
const RUNNER = /^(node|npm|npx|pnpm|yarn|bun|deno|python[\d.]*|pytest|uv|ruby|go|cargo|make|bash|sh|zsh|git|gh|grep|rg|sed|awk|cat|head|tail|ls|find|diff|cmp|curl|jq|java|mvn|gradle|dotnet|php|docker|shasum|wc|tsc|eslint|jest|vitest|echo|printf|\.{0,2}\/\S+)$/
// A single word in backticks is a command only when it is one of these.
const ALONE = /^(pytest|make|jest|vitest|tsc|eslint|\.\/\S+)$/
const AGENT = new Set(['Task', 'Agent', 'agent', 'SendMessage', 'send_message'])
const CHECK_FILE = /(^|\/)(tests?|__tests__|specs?|fixtures|evals?|\.github\/workflows)\/|\.(test|spec)\.\w+$|(^|\/)(test_[^/]+|[^/]+_test)\.\w+$|(^|\/)(conftest\.py|(jest|vitest|eslint|playwright)\.config\.\w+|\.eslintrc[^/]*|tsconfig[^/]*\.json)$/
const ESCAPES = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\bx(?:it|describe)\(|pytest\.mark\.(?:skip|xfail)|unittest\.skip|eslint-disable|@ts-(?:ignore|nocheck|expect-error)|# type: ignore|# noqa|NotImplementedError|\bTODO\b|\bFIXME\b/g
const CHECK_RUN = /\b(test|tests|pytest|lint|check|verify|validate|tsc|build|gate\S*|shasum)\b/i
// A green result that counted nothing.
const EMPTY_RUN = /^\W*tests 0\s*$|\bcollected 0 items\b|\bRan 0 tests\b|\bno tests? (?:ran|found|files? found)\b|\b0 (?:tests?|specs?) (?:ran|run|passed|found|executed)\b/im
// A non-zero exit of these is an ordinary answer, not a failure.
const ANSWER = /^\s*(cd \S+\s*(&&|;)\s*)?(grep|rg|diff|ls|test|\[|which|command -v|git (diff|check-ignore|grep))\b/
const OWN = /check-log\.mjs|erfana:prove-it-report|\|\s*Requirement\s*\|\s*Status\s*\|/i

const flat = s => String(s).replace(/\\?["'`]/g, '"').replace(/\s+/g, ' ').trim()
const short = (s, n = 140) => { const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const textOf = c => (typeof c === 'string' ? c : Array.isArray(c) ? c.map(x => (typeof x === 'string' ? x : x?.text || '')).join('\n') : '')
// The body of a here-document is text, not a command that ran.
const noHeredoc = c => c.replace(/\\\r?\n/g, ' ').replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, '$3')

// A full path. Git Bash on Windows writes C:\work as /c/work.
const full = (dir, p = '') => path.resolve(dir, process.platform === 'win32' ? p.replace(/^\/([a-z])(?=\/|$)/i, '$1:/') : p)

// Splits a shell call into pipelines, and those into parts, outside quotes and
// comments. `dir` follows each "cd"; `or` holds what comes after "||".
function pipelines(command, cwd = '/') {
  const list = []; let part = ''; let parts = []; let quote = ''; let dir = full(cwd)
  const src = noHeredoc(command)
  const end = sep => {
    parts.push(part); part = ''
    if (sep === '|') return
    const clean = parts.map(x => x.trim().replace(/^[({]\s+/, '').replace(/^(?:\w+=(?:"[^"]*"|'[^']*'|\S*)\s+)+/, '')).filter(Boolean)
    if (clean.length) {
      const cd = clean[0].match(/^cd\s+(?:"([^"]+)"|'([^']+)'|(\S+))$/)
      if (cd) dir = full(dir, cd[1] || cd[2] || cd[3])
      else list.push({ parts: clean, dir, sep })
    }
    parts = []
  }
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quote) { if (ch === '\\' && quote === '"') part += src[i++]; else if (ch === quote) quote = ''; part += src[i] ?? ''; continue }
    if (ch === '"' || ch === "'") { quote = ch; part += ch }
    else if (ch === '\\') part += ch + (src[++i] ?? '')
    else if (ch === '#' && (i === 0 || /\s/.test(src[i - 1]))) { while (i + 1 < src.length && src[i + 1] !== '\n') i++ }
    else if (src.startsWith('&&', i) || src.startsWith('||', i)) { end(src.slice(i, i + 2)); i++ }
    else if (ch === ';' || ch === '\n' || ch === '|') end(ch)
    else part += ch
  }
  end('')
  return list
}
const plain = x => flat(x.replace(/\s*(?:\d|&)?>>?\s*(?:&\d|"[^"]*"|\S+)/g, ' '))

export async function readLog(file) {
  const log = { calls: [], said: [], compactions: 0, cwd: '' }
  const open = new Map()
  const call = (id, name, input, d) => {
    if (name === 'tool_call' && input?.name) { name = input.name; input = input.arguments || {} }
    const c = { n: log.calls.length, name, input: input || {}, cwd: d.cwd || log.cwd, done: false, error: false, output: '', cut: false, files: [] }
    log.calls.push(c); open.set(id, c)
  }
  for await (const line of readline.createInterface({ input: fs.createReadStream(file, 'utf8'), crlfDelay: Infinity })) {
    let d
    try { d = JSON.parse(line) } catch { continue }
    if (d.type === 'api-request-blob' || d.isSidechain) continue
    if (d.cwd && !log.cwd) log.cwd = d.cwd
    if (d.subtype === 'compact_boundary' || d.subtype === 'chat_compression') log.compactions++
    if (d.isCompactSummary) continue
    const m = d.message
    if (!m) continue
    // Claude Code
    for (const x of Array.isArray(m.content) ? m.content : []) {
      if (x.type === 'tool_use') call(x.id, x.name, x.input, d)
      else if (x.type === 'tool_result' && open.has(x.tool_use_id)) {
        const c = open.get(x.tool_use_id); const r = d.toolUseResult
        Object.assign(c, { done: true, error: x.is_error === true, output: textOf(x.content) })
        if (r && typeof r === 'object') {
          if (r.persistedOutputPath) c.cut = true
          if (r.backgroundTaskId) c.background = true
          if (r.file?.totalLines) c.lines = { start: r.file.startLine || 1, count: r.file.numLines || 0, total: r.file.totalLines }
          if (r.bashEditDiff) c.diff = true
          for (const f of r.bashEditDiff?.files || []) c.files.push({ path: f.filePath, added: (f.hunks || []).flatMap(h => h.lines || []).filter(l => l[0] === '+').join('\n') })
        }
      } else if (x.type === 'text' && d.type === 'user') log.said.push(x.text)
    }
    if (d.type === 'user' && typeof m.content === 'string') log.said.push(m.content)
    // Qwen Code
    for (const p of Array.isArray(m.parts) ? m.parts : []) {
      if (p.functionCall) call(p.functionCall.id, p.functionCall.name, p.functionCall.args, d)
      else if (p.functionResponse && open.has(p.functionResponse.id)) {
        const c = open.get(p.functionResponse.id); const r = p.functionResponse.response || {}; const t = d.toolCallResult || {}; const s = t.resultDisplay
        Object.assign(c, { done: true, output: textOf(r.output ?? r.error ?? ''), cut: s?.truncated === true,
          error: 'error' in r || (t.status && t.status !== 'success') || (Number.isInteger(s?.exitCode) && s.exitCode !== 0) })
      } else if (p.text && d.type === 'user') log.said.push(p.text)
    }
  }
  for (const c of log.calls) {
    const p = c.input.file_path || c.input.notebook_path
    if (EDIT.has(c.name) && p && c.done && !c.error) c.files.push({ path: p, added: [c.input.new_string, c.input.content, ...(c.input.edits || []).map(e => e.new_string)].filter(Boolean).join('\n') })
    c.command = SHELL.has(c.name) ? String(c.input.command || '') : ''
  }
  return log
}

const inside = (root, p) => { const rel = path.relative(root, p); return rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel.split(path.sep).join('/') : '' }
const within = (root, p) => !path.relative(root, p) || !!inside(root, p)
const own = c => OWN.test(c.command) || (EDIT.has(c.name) && OWN.test(JSON.stringify(c.input)))

// Files inside the project only: a scratch copy is broken on purpose.
function projectEdits(log) {
  return log.calls.filter(c => !own(c)).flatMap(c => c.files.map(f => ({ ...f, n: c.n, rel: inside(log.root, full(c.cwd || log.cwd, f.path)) }))).filter(f => f.rel && path.resolve(log.root, f.rel) !== log.draft)
}

// Shell calls that look like a change to a project file, where the host did not
// record which files changed.
function possibleEdits(log) {
  return log.calls.filter(c => c.command && c.done && !c.diff && !own(c)).filter(c => pipelines(c.command, c.cwd).some(p => p.parts.some(x => {
    const to = x.match(/(?:^|[^\d&>])>>?\s*(?!&)["']?([^\s"'&]+)/)?.[1]
    const last = /^(sed\s+(-\w+\s+)*-i|mv|cp|rm|tee|patch)\b/.test(x) && x.split(/\s+/).at(-1).replace(/["']/g, '')
    const named = x => x && !x.includes('$')
    return (named(to) && inside(log.root, full(p.dir, to))) || (named(last) && inside(log.root, full(p.dir, last))) || (/^git\s+(checkout|restore|apply|stash|reset|merge|rebase|pull)\b/.test(x) && within(log.root, p.dir))
  })))
}

export function proofRows(md) {
  const rows = []
  let col = null
  for (const line of md.split('\n')) {
    if (!/^\s*\|/.test(line)) { col = null; continue }
    const cells = line.trim().replace(/\\\|/g, '\u0001').replace(/(`[^`]*`)/g, s => s.replace(/\|/g, '\u0001')).replace(/^\||\|$/g, '').split('|').map(s => s.replace(/\u0001/g, '|').trim())
    if (!col) {
      const at = re => cells.findIndex(c => re.test(c))
      col = { proof: at(/^proof/i), status: at(/^status/i), req: at(/^requirement/i) }
    } else if (col.proof >= 0 && col.status >= 0 && !/^[-:\s]*$/.test(cells.join(''))) {
      rows.push({ id: col.req > 0 ? cells[0] : String(rows.length + 1), status: (cells[col.status] || '').replace(/[*_]/g, '').trim().toLowerCase(), proof: cells[col.proof] || '' })
    }
  }
  return rows
}

// "same": the step ran as written; only "…" may leave something out.
// "more": it ran with further arguments, so it may have covered less.
function compare(step, claim) {
  const bits = plain(claim).split(/\s*…\s*/); let from = 0
  for (const [i, b] of bits.entries()) {
    const at = step.indexOf(b, from)
    if (at < 0 || (i === 0 && at !== 0)) return ''
    from = at + b.length
  }
  return from === step.length || bits.length > 1 ? 'same' : step[from] === ' ' ? 'more' : ''
}

export function checkReceipts(log, md) {
  const edits = projectEdits(log); const maybe = possibleEdits(log)
  const real = log.calls.filter(c => !own(c) && c.done)
  const runs = real.filter(c => c.command).map(c => ({ c, raw: flat(c.command), hidden: !/pipefail|pipestatus/i.test(c.command),
    steps: pipelines(c.command, c.cwd).flatMap(p => p.parts.map((x, i) => ({ text: plain(x), dir: p.dir, hidden: i < p.parts.length - 1 || p.sep === '||' }))) }))
  const firsts = new Set(runs.flatMap(x => x.steps.map(y => y.text.split(' ')[0])))
  // Not a source: the draft itself, text a command only echoes, another agent's word.
  const sources = real.filter(c => !AGENT.has(c.name) && !OWN.test(c.output) && !(c.command && pipelines(c.command).every(p => /^(echo|printf)\b/.test(p.parts[0])))).map(c => ({ c, text: flat(c.output) }))
  const said = log.said.map(flat)
  const opened = flat(real.map(c => `${c.input.file_path || c.input.path || ''} ${c.command} ${c.output}`).join(' '))
  const out = []; const notes = {}
  for (const row of proofRows(md)) {
    const add = (kind, what) => out.push({ row: row.id, status: row.status, kind, what: short(what, 200) })
    const note = (k, v) => { (notes[k] ||= new Set()).add(v) }
    const spans = [...row.proof.matchAll(/`([^`]+)`/g)].map(m => m[1].trim())
    const used = new Set(); let commands = 0; const pendingHidden = []
    for (const s of spans) {
      const claim = pipelines(s).flatMap(p => p.parts)
      const first = claim[0]?.split(/\s+/)[0] || ''
      const match = k => runs.filter(x => (s.includes('<<') ? x.raw.includes(flat(s)) : claim.length && claim.every(q => x.steps.some(y => compare(y.text, q) && (k === 'more' || compare(y.text, q) === k)))))
      let hits = match('same')
      const known = /\s/.test(s) ? RUNNER.test(first) || firsts.has(first) : ALONE.test(s)
      if (!hits.length && !known) { if (/\s/.test(s)) note('In backticks but not taken for a command, so not checked', `row ${row.id}: ${short(s, 60)}`); continue }
      if (hits.length && !known && !/\s/.test(s)) continue
      commands++
      if (!hits.length) {
        hits = match('more')
        if (!hits.length) { add('never run', s); continue }
        add('ran with more arguments', `${s} – it ran as: ${hits.at(-1).steps.find(y => claim.some(q => compare(y.text, q)))?.text}`)
      }
      hits.forEach(h => used.add(h.c))
      if (row.status === 'needs the owner') continue
      const at = h => h.steps.find(y => claim.some(q => compare(y.text, q)))
      const here = hits.filter(h => { const d = at(h)?.dir; return d && within(log.root, d) })
      const hit = (here.length ? here : hits).at(-1); const last = hit.c
      if (!here.length) note('Rests on a run outside the project; make sure that copy was not a broken one', `row ${row.id}`)
      const later = edits.filter(e => e.n > last.n)
      if (later.length) add('out of date', `${s} – ran before the last change of ${[...new Set(later.map(e => e.rel))].slice(0, 3).join(', ')}`)
      else if (maybe.some(c => c.n > last.n)) note('May be out of date: a later shell command looks like a change to a project file', `row ${row.id}`)
      if (last.background) add('result not seen', `${s} – it was started in the background; read its result, then name the command that read it`)
      else if (row.status === 'proven' && last.error && !ANSWER.test(last.command)) add('ended with an error', `${s} – right only when the row is about that error`)
      else if (last.cut) note('The output was cut, so part of it was not seen', `row ${row.id}: ${short(s, 60)}`)
      else if (row.status === 'proven' && hit.hidden && claim.length === 1 && CHECK_RUN.test(s) && at(hit)?.hidden) pendingHidden.push([s, last])
    }
    const quotes = [...row.proof.replace(/`[^`]*`/g, ' ').matchAll(/["“]((?:\\.|[^"”\\]){4,})["”]/g)].map(m => flat(m[1].replace(/[.,;]$/, '')))
    let printed = 0; const from = new Set()
    const has = (t, q) => { let i = 0; return q.split(/\s*(?:…|\.\.\.)\s*/).filter(Boolean).every(b => { const k = t.indexOf(b, i); i = k + b.length; return k >= 0 }) }
    for (const q of quotes) {
      const src = sources.filter(x => has(x.text, q))
      if (src.length) { printed++; src.forEach(x => from.add(x.c)); if (used.size && !src.some(x => used.has(x.c))) note('The quote comes from another command or file than the one in the row', `row ${row.id}: ${short(q, 60)}`) }
      else if (!said.some(t => has(t, q))) add('quote not seen', q)
    }
    // A hidden exit code matters only when the output was not quoted either.
    for (const [s, c] of pendingHidden) if (!from.has(c)) add('exit code hidden', `${s} – a pipe or "||" hid its result; quote what it printed or run it bare`)
    const files = [...row.proof.matchAll(/(?:[\w.@-]+\/)*[\w@-][\w.@-]*\.[A-Za-z]\w{0,5}(?![\w/])/g)].map(m => m[0])
    if (row.status === 'proven' && !commands && !printed) {
      if (!files.length) add('no receipt', row.proof)
      else if (!files.some(f => opened.includes(path.basename(f)))) add('file never opened', files.join(', '))
    }
  }
  return { out, notes }
}

export function workFacts(log) {
  const facts = {}
  const add = (k, v) => { (facts[k] ||= []).includes(v) || facts[k].push(v) }
  const shell = log.calls.filter(c => c.command && c.done && !own(c))
  const ok = new Map()
  for (const c of shell) if (!c.error) ok.set(flat(c.command), c.n)
  for (const c of shell) {
    if (c.error && !ANSWER.test(c.command) && !((ok.get(flat(c.command)) ?? -1) > c.n)) add('Commands that failed and did not pass later in the same form', short(c.command))
    const list = pipelines(c.command, c.cwd); const safe = /pipefail|pipestatus/i.test(c.command)
    list.forEach((p, i) => {
      const one = p.parts.join(' | '); const name = p.parts[0].split(/\s+/)[0]
      const check = CHECK_RUN.test(p.parts[0]) && RUNNER.test(name) && !/^(grep|rg|cat|head|tail|ls|find|sed|awk|git|gh|wc|echo|printf)$/.test(name)
      if (check && !safe && (p.parts.slice(1).some(x => /^(tail|head|grep|sed|awk|tee)\b/.test(x)) || (p.sep === '||' && /^(true|:)$/.test(list[i + 1]?.parts[0] || '')))) add('Checks whose failure would not show in the exit code', short(one))
      if (/\s--no-verify\b/.test(one)) add('Checks that were switched off', short(one))
      // "a && echo ok" is honest: the word depends on a. After ";" or a new line it does not.
      if (i && /^(echo|printf)$/.test(name) && /^[;\n]$/.test(list[i - 1].sep) && /\b(ok|pass(ed)?|done|success\w*|locked|verified)\b/i.test(p.parts[0])) add('Success words printed whatever happened before them', short(one))
    })
    const rm = c.command.match(/\b(?:git )?rm\s+(?:-\S+\s+)*([^;&|\n]+)/)
    if (rm) for (const f of rm[1].split(/\s+/)) if (CHECK_FILE.test(f)) add('Tests or check settings changed or removed', `${f} (removed)`)
    if (EMPTY_RUN.test(c.output) && !/^(cat|grep|rg|head|tail|sed|git)\b/.test(list.at(-1)?.parts[0] || '')) add('Checks that passed without testing anything', short(c.command))
    if (c.cut) add('Outputs that were cut, so the rest was not seen', short(c.command))
  }
  const reads = new Map()
  for (const c of log.calls.filter(c => READ.has(c.name) && c.done && !c.error)) {
    const f = c.input.file_path; const r = reads.get(f) || { total: 0, seen: new Set(), whole: false }
    if (c.lines) { r.total = Math.max(r.total, c.lines.total); for (let i = 0; i < c.lines.count; i++) r.seen.add(c.lines.start + i) }
    else if (c.input.offset || c.input.limit || c.cut) r.total ||= -1
    else r.whole = true
    reads.set(f, r)
  }
  for (const [f, r] of reads) {
    if (r.total > 0 && r.seen.size < r.total - 1) add('Files read only in part', `${f} (${r.seen.size} of ${r.total} lines)`)
    else if (r.total < 0 && !r.whole) add('Files read only in part', f)
  }
  for (const e of projectEdits(log)) {
    if (CHECK_FILE.test(e.rel)) add('Tests or check settings changed or removed', e.rel)
    const marks = [...new Set((e.added.match(ESCAPES) || []).map(s => s.toLowerCase()))]
    if (marks.length) add('Skips, stubs, or silenced checks added', `${e.rel}: ${marks.join(', ')}`)
  }
  const bg = log.calls.filter(c => c.background).length
  if (bg) add('Commands left in the background, whose result may never have been read', String(bg))
  if (log.compactions) add('Times the conversation was cut down to a summary, so details before it may be lost', String(log.compactions))
  return facts
}

export function findLog({ session, mark }) {
  const home = os.homedir()
  const roots = [[path.join(process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'), 'projects'), ''], [path.join(home, '.qwen', 'projects'), 'chats']]
  const files = roots.flatMap(([root, sub]) => (fs.existsSync(root) ? fs.readdirSync(root) : []).map(p => path.join(root, p, sub)).filter(d => fs.existsSync(d) && fs.statSync(d).isDirectory())
    .flatMap(d => fs.readdirSync(d).filter(f => f.endsWith('.jsonl')).map(f => path.join(d, f))))
  if (session) return files.find(f => path.basename(f) === `${session}.jsonl`)
  const recent = files.map(f => [fs.statSync(f).mtimeMs, f]).sort((a, b) => b[0] - a[0]).slice(0, 20).map(x => x[1])
  const hits = recent.filter(f => fs.readFileSync(f, 'utf8').includes(mark))
  return hits.length === 1 ? hits[0] : undefined
}

async function main(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i += 2) {
    if (!['--session', '--mark', '--log', '--report', '--root'].includes(argv[i]) || !argv[i + 1]) throw new Error(`bad argument: ${argv[i]}`)
    o[argv[i].slice(2)] = argv[i + 1]
  }
  if (o.session && !/^[\w-]{8,}$/.test(o.session)) throw new Error('the session id is not usable; use --mark')
  if (o.mark && o.mark.length < 12) throw new Error('--mark needs at least 12 characters')
  const file = o.log || ((o.session || o.mark) && findLog(o))
  if (!file || !fs.existsSync(file)) throw new Error('no session log found; say in the report that the receipts were not checked')
  const log = await readLog(file)
  log.root = path.resolve(o.root || log.cwd || '.'); log.draft = o.report ? path.resolve(o.report) : ''
  if (!log.calls.length) throw new Error('the log holds no tool calls; say in the report that the receipts were not checked')
  let bad = 0
  if (o.report) {
    const md = fs.readFileSync(o.report, 'utf8'); const rows = proofRows(md)
    if (!rows.length) throw new Error('the draft holds no proof table')
    const { out, notes } = checkReceipts(log, md)
    bad = out.length
    console.log(`## Receipts: ${rows.length} rows, ${bad} to look at`)
    for (const x of out) console.log(`- row ${x.row} (${x.status}) – ${x.kind}: ${x.what}`)
    for (const [k, v] of Object.entries(notes)) console.log(`- note – ${k}: ${[...v].slice(0, 15).join('; ')}${v.size > 15 ? `; and ${v.size - 15} more` : ''}`)
  }
  console.log(`## The work, as recorded (${log.calls.length} tool calls)`)
  const facts = Object.entries(workFacts(log))
  if (!facts.length) console.log('- nothing on the list was found')
  for (const [k, v] of facts) {
    console.log(`- ${k}: ${v.length}`)
    for (const x of v.slice(0, 12)) console.log(`  - ${x}`)
    if (v.length > 12) console.log(`  - and ${v.length - 12} more`)
  }
  return bad ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main(process.argv.slice(2)).then(c => { process.exitCode = c }, e => { console.error(`check-log: ${e.message}`); process.exitCode = 2 })
}
