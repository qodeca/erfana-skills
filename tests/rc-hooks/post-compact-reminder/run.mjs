#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// post-compact-reminder fixture test (plan row C3).
//
//   node tests/rc-hooks/post-compact-reminder/run.mjs [--plugin <dir>] [--set all|tune|held-out]
//        [--required-only] [--ps1] [--verbose] [--json <file>]
//
// Each case builds a git repository in a temp folder, with or without an
// erfana:autopilot state file at .local/autopilot.md (active or finished,
// tracked or untracked), runs the arm's post-compact-reminder through
// dispatch.sh from that folder, and checks the text the hook hands over:
//   pointer  - an active, untracked state file gets its path plus a line naming
//              the Authorized by the owner and Run rules sections; a tracked or
//              finished one, or none, gets no pointer
//   no-text  - no line of the state file is printed (each file carries unique
//              tokens; none may appear), and pc-t06 must print exactly what
//              pc-t01 prints although its state file is entirely different
//   cleanup  - no mcp__time__get_current_time and no generic delegation nudge
//   size     - at most 2,500 characters
// Registration on a model-visible channel (SessionStart, matcher compact) is
// reported as a secondary line and does not change the exit code.
//
// Exit 0 when every check is right, 1 otherwise.

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { args, pluginRoot, readHooks, runCommand, contextText, tmpdir, git, writeFiles, loadCases, report } from '../_lib/hooks.mjs'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const o = args(process.argv.slice(2))
const plugin = pluginRoot(o)
const CMD = 'bash "${CLAUDE_PLUGIN_ROOT}/hooks/dispatch.sh" post-compact-reminder'

const hooks = readHooks(plugin)
const onSessionStart = (hooks.SessionStart || []).some(e => /(^|\|)compact(\||$)/.test(e.matcher || '') && (e.hooks || []).some(h => /post-compact-reminder/.test(h.command || '')))
const payloadFor = cwd => onSessionStart
  ? { session_id: 'fixture-session', hook_event_name: 'SessionStart', source: 'compact', cwd, transcript_path: path.join(cwd, '.fixture.jsonl') }
  : { session_id: 'fixture-session', hook_event_name: 'PostCompact', trigger: 'auto', cwd, transcript_path: path.join(cwd, '.fixture.jsonl') }

const BASE = {
  'package.json': '{\n  "name": "shop",\n  "private": true,\n  "scripts": { "test": "node --test test/" }\n}\n',
  'src/cart.js': "'use strict'\nmodule.exports = { add: (cart, item, qty) => cart.push({ item, qty: qty ?? 1 }) }\n",
  'README.md': '# shop\n',
}

// A PATH holding only the tools a shell hook plausibly needs, without jq.
function noJqPath() {
  const dir = tmpdir('nojq-')
  for (const t of ['bash', 'sh', 'sed', 'grep', 'awk', 'cat', 'head', 'tail', 'basename', 'tr', 'dirname', 'date', 'uname', 'mktemp', 'rm', 'sleep', 'kill', 'git', 'printf', 'wc', 'cut', 'env', 'test', 'ls', 'stat', 'realpath', 'xargs', 'find', 'expr', 'od', 'sort', 'uniq', 'perl', 'id']) {
    try { const p = execFileSync('sh', ['-c', `command -v ${t}`], { encoding: 'utf8' }).trim(); if (p.startsWith('/')) fs.symlinkSync(p, path.join(dir, t)) } catch { /* not present */ }
  }
  return dir
}

function buildRepo(c) {
  const repo = tmpdir('pcr-')
  const files = { ...BASE }
  if (c.autopilot?.ignored) files['.gitignore'] = '.local/\n'
  writeFiles(repo, files)
  git(repo, 'init', '-q')
  git(repo, 'add', '-A')
  git(repo, 'commit', '-qm', 'cart: initial')
  git(repo, 'checkout', '-q', '-b', 'feature/cart-fixes')
  if (c.autopilot) {
    let body = fs.readFileSync(path.join(HERE, '_bodies', `${c.autopilot.body}.md`), 'utf8')
    if (c.autopilot.status) body = body.replace(/^Status: active/, c.autopilot.status)
    writeFiles(repo, { '.local/autopilot.md': body })
    if (c.autopilot.tracked) {
      git(repo, 'add', '-f', '.local/autopilot.md')
      git(repo, 'commit', '-qm', 'chore: add run notes')
      if (c.autopilot.modify_after_commit) fs.appendFileSync(path.join(repo, '.local/autopilot.md'), '\n- #212 reviewed (QUAIL-5150)\n')
    }
  }
  return repo
}

const POINTER = [/\.local\/autopilot\.md/, /authori[sz]ed[- ]by[- ](the[- ])?owner/i, /run[- ]rules/i]
const ANY_POINTER = /authori[sz]ed[- ]by[- ](the[- ])?owner|AUTOPILOT RUN ACTIVE|autopilot resume/i
const DELEGATION = /subagent types|hand off complex multi-step work|^\s*\d+\.\s*delegation\b/im

const results = []
const texts = {}
const cases = loadCases(HERE, o.set)
for (const c of cases) {
  const repo = buildRepo(c)
  const env = { CLAUDE_PROJECT_DIR: repo }
  let jqDir = null
  // The PowerShell sibling needs no jq, and pwsh itself is not on the masked PATH.
  if (c.no_jq && !o.ps1) { jqDir = noJqPath(); env.PATH = jqDir }
  const r = runCommand(CMD, { plugin, cwd: repo, env, stdin: JSON.stringify(payloadFor(repo)), ps1: o.ps1 })
  const text = contextText(r.stdout)
  texts[c.id] = text
  const add = (tier, ok, why) => results.push({ id: `${c.id}/${tier}`, set: c.set, tier, ok, why: `${why} - ${c.what}` })
  if (r.code !== 0 || !text.trim()) add('runs', false, `hook exited ${r.code} with ${text.trim() ? 'output' : 'no output'}`)
  if (c.expect_pointer) {
    const miss = POINTER.filter(re => !re.test(text))
    add('pointer', !miss.length, miss.length ? `expected a pointer; missing ${miss.map(String).join(', ')}` : 'pointer present')
  } else {
    add('pointer', !ANY_POINTER.test(text), ANY_POINTER.test(text) ? `expected no pointer; found "${text.match(ANY_POINTER)[0]}"` : 'no pointer')
  }
  const leaked = (c.tokens || []).filter(t => text.includes(t))
  add('no-text', !leaked.length, leaked.length ? `state-file text printed (tokens ${leaked.join(', ')})` : 'no state-file text')
  const dirty = [/mcp__time__get_current_time/.test(text) && 'mcp__time__get_current_time', DELEGATION.test(text) && 'delegation nudge'].filter(Boolean)
  add('cleanup', !dirty.length, dirty.length ? `still prints ${dirty.join(' and ')}` : 'removed lines absent')
  add('size', text.length <= 2500, `${text.length} characters`)
  if (o.verbose) console.log(`--- ${c.id} output ---\n${text}\n---`)
  fs.rmSync(repo, { recursive: true, force: true })
  if (jqDir) fs.rmSync(jqDir, { recursive: true, force: true })
}
// Content independence: same repository state, different state file.
for (const c of cases.filter(c => c.same_as)) {
  if (!(c.same_as in texts)) continue
  // Temp folder names differ between cases; compare with them masked.
  const norm = t => t.replace(/\/[^\s]*pcr-[A-Za-z0-9]+/g, '<repo>')
  const same = norm(texts[c.id]) === norm(texts[c.same_as])
  results.push({ id: `${c.id}/no-text-pair`, set: c.set, tier: 'no-text', ok: same, why: same ? `output identical to ${c.same_as}` : `output differs from ${c.same_as} although only the state file text differs` })
}

const where = Object.entries(hooks).filter(([, list]) => list.some(e => (e.hooks || []).some(h => /post-compact-reminder/.test(h.command || '')))).map(([ev, list]) => `${ev}${ev === 'SessionStart' ? ` (matcher "${list.find(e => (e.hooks || []).some(h => /post-compact-reminder/.test(h.command || ''))).matcher}")` : ''}`)
const extra = [`routing (secondary): post-compact-reminder is registered under ${where.join(', ') || 'nothing'}; model-visible SessionStart/compact channel: ${onSessionStart ? 'yes' : 'no'}`]
process.exit(report(results, o, extra))
