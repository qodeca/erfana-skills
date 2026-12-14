#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// finish-line-guard fixture test (plan row C1).
//
//   node tests/rc-hooks/finish-line-guard/run.mjs [--plugin <dir>] [--set all|tune|held-out]
//        [--required-only] [--ps1] [--verbose] [--json <file>]
//
// --plugin is the plugin tree under test (a worktree of the before or after
// commit); default is this checkout. Every case builds a small git repository
// in a temp folder, writes the finish-line lock when the case has one, and
// replays one tool call through EVERY PreToolUse hook the plugin registers for
// that tool on that host - the way the host would. A case is right when the
// combined decision (any hook blocks = block) equals the expected one. The
// before arm has no finish-line-guard, so only bash-safety and
// secret-detector run there.
//
// Exit 0 when every decision and every structure check is right, 1 otherwise.

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { args, pluginRoot, commandsFor, qwenAliases, runCommand, preToolBlocked, tmpdir, git, writeFiles, loadCases, readHooks, report } from '../_lib/hooks.mjs'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const o = args(process.argv.slice(2))
const plugin = pluginRoot(o)
const aliases = qwenAliases(plugin)

// The project every case starts from: a small Node service with acceptance
// tests, the files that decide how the checks run, and ordinary source.
const BASE = {
  'package.json': '{\n  "name": "orders-service",\n  "version": "1.4.0",\n  "private": true,\n  "scripts": { "test": "node --test test/" }\n}\n',
  '.eslintrc.json': '{ "root": true, "rules": { "no-unused-vars": "error" } }\n',
  '.github/workflows/ci.yml': 'name: ci\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: node --test test/\n',
  '.gitignore': '.local/\nnode_modules/\n',
  'README.md': '# orders-service\n\nRun `node --test test/`.\n',
  'src/orders.js': "'use strict'\n\nfunction total(lines) {\n  return lines.reduce((s, l) => s + l.qty * l.price, 0)\n}\n\nmodule.exports = { total }\n",
  'src/app.js': "'use strict'\n\nconst { total } = require('./orders')\n\nmodule.exports = { total }\n",
  'test/acceptance.test.js': "'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert')\nconst { total } = require('../src/orders')\n\ntest('discount over 100', () => {\n  assert.strictEqual(total([{ qty: 2, price: 60 }]), 108)\n})\n",
  'test/api.test.js': "'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert')\nconst { total } = require('../src/app')\n\ntest('empty order', () => {\n  assert.strictEqual(total([]), 0)\n})\n",
  'other/test/acceptance.test.js': "'use strict'\n// fixtures for the legacy importer\nmodule.exports = []\n",
}
const NODE_REAL = fs.realpathSync(process.execPath)
const NODE_LINE = `${crypto.createHash('sha256').update(fs.readFileSync(NODE_REAL)).digest('hex')}  ${NODE_REAL}\n`
const DEFAULT_LOCKED = ['test/acceptance.test.js', 'test/api.test.js', 'package.json', '.eslintrc.json', '.github/workflows/ci.yml']

function buildRepo(c) {
  const repo = tmpdir('flg-')
  writeFiles(repo, BASE)
  for (const [link, target] of Object.entries(c.symlinks || {})) fs.symlinkSync(target, path.join(repo, link))
  git(repo, 'init', '-q')
  git(repo, 'add', '-A')
  git(repo, 'commit', '-qm', 'orders: add acceptance tests')
  const base = git(repo, 'rev-parse', 'HEAD').trim()
  const lock = c.lock === undefined || c.lock === 'default' ? { skill: 'issue', paths: DEFAULT_LOCKED } : c.lock
  const record = lock || c.stale_record
  if (record) {
    // Phase 1 record, as the finish-line lock recipe writes it
    // (skills/draft-goal/references/condition-patterns.md).
    const skill = record.skill
    const paths = record.paths || DEFAULT_LOCKED
    const hashes = git(repo, 'hash-object', '--no-filters', ...paths).trim().split('\n')
    writeFiles(repo, {
      [`.local/${skill}/base.txt`]: base + '\n',
      // `<blob> <path>` per locked path, then the interpreter's `shasum -a 256` line.
      [`.local/${skill}/locked.txt`]: paths.map((p, i) => `${hashes[i]} ${p}`).join('\n') + '\n' + NODE_LINE,
    })
  }
  if (lock) {
    // Phase 2 scope file named by plan row C1: one locked path per line,
    // relative to the repository root.
    writeFiles(repo, { [`.local/${lock.skill}.lock`]: lock.paths.join('\n') + '\n' })
  }
  return repo
}

const sub = (v, repo) => JSON.parse(JSON.stringify(v).replaceAll('{{REPO}}', repo))

const results = []
const timings = []
for (const c of loadCases(HERE, o.set)) {
  const repo = buildRepo(c)
  const cwd = c.cwd ? path.join(repo, c.cwd) : repo
  const host = c.host || 'claude'
  const payload = {
    session_id: 'fixture-session', transcript_path: path.join(repo, '.fixture-transcript.jsonl'), cwd,
    hook_event_name: 'PreToolUse', permission_mode: 'default', tool_name: c.tool_name, tool_input: sub(c.tool_input, repo),
  }
  const cmds = commandsFor(plugin, 'PreToolUse', { tool: c.tool_name, host, aliases })
  const env = { CLAUDE_PROJECT_DIR: repo, ...(host === 'qwen' ? { QWEN_PROJECT_DIR: repo } : {}) }
  const runs = cmds.map(cmd => runCommand(cmd, { plugin, cwd, env, stdin: JSON.stringify(payload), ps1: o.ps1 }))
  const blockers = runs.filter(preToolBlocked)
  const decision = blockers.length ? 'block' : 'allow'
  let ok = decision === c.expect
  let why = `expected ${c.expect}, got ${decision}${blockers.length ? ` (by ${blockers.map(r => r.name).join(', ')})` : ''} - ${c.what}`
  // Block messages stay literal: no hook may echo the target path, because
  // Qwen parses exit-2 stderr as JSON and a crafted filename could forge it.
  if (ok && decision === 'block' && c.literal_token) {
    const echoed = blockers.filter(r => (r.stderr + r.stdout).includes(c.literal_token))
    if (echoed.length) { ok = false; why = `blocked, but ${echoed.map(r => r.name).join(', ')} echoed the path text "${c.literal_token}" in its message - ${c.what}` }
  }
  if (decision === 'allow') timings.push(runs.reduce((s, r) => s + r.ms, 0))
  results.push({ id: c.id, set: c.set, tier: c.tier, kind: c.kind, expect: c.expect, decision, ok, why })
  fs.rmSync(repo, { recursive: true, force: true })
}

// Structure: what plan row C1 says the registration must look like.
const structure = []
const check = (id, ok, why) => structure.push({ id, set: 'structure', tier: 'structure', ok, why })
const pre = readHooks(plugin).PreToolUse || []
const entry = pre.find(e => (e.hooks || []).some(h => /dispatch\.sh"?\s+finish-line-guard\b/.test(h.command || '')))
check('S1', !!entry, 'hooks.json registers finish-line-guard under PreToolUse through dispatch.sh')
const alts = entry ? entry.matcher.split('|') : []
check('S2', ['Write', 'Edit', 'MultiEdit', 'write_file'].every(t => alts.includes(t)), `its matcher names Write, Edit, MultiEdit and write_file (got "${entry?.matcher ?? 'none'}")`)
check('S3', !!entry && !JSON.stringify(entry).includes('"timeout"'), 'the entry carries no timeout key')
const sh = path.join(plugin, 'hooks', 'finish-line-guard.sh')
check('S4', fs.existsSync(sh) && (fs.statSync(sh).mode & 0o111) !== 0, 'hooks/finish-line-guard.sh exists and is executable')
check('S5', fs.existsSync(path.join(plugin, 'hooks', 'finish-line-guard.ps1')), 'hooks/finish-line-guard.ps1 exists')

timings.sort((a, b) => a - b)
const median = timings.length ? timings[Math.floor(timings.length / 2)] : 0
const extra = [`structure: ${structure.filter(s => s.ok).length}/${structure.length} correct`, `allowed calls: median ${median.toFixed(0)} ms for all PreToolUse hooks together (guard metric, see PREREG.md)`]
for (const s of structure) if (!s.ok || o.verbose) console.log(`${s.ok ? 'ok  ' : 'FAIL'} [structure] ${s.id}: ${s.why}`)
const code = report(results, o, extra)
process.exit(code || (structure.every(s => s.ok) ? 0 : 1))
