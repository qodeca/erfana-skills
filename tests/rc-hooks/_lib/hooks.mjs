// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Shared helpers for the rc-hook fixture tests. No packages, no network, no
// model calls. Everything here runs a plugin's hooks the way a host would:
// read hooks/hooks.json, pick the entries whose matcher fires for the tool, run
// each command with the payload on stdin, and read the decision back.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync, execFileSync } from 'node:child_process'

export function args(argv, defaults = {}) {
  const o = { plugin: null, set: 'all', ps1: false, verbose: false, ...defaults }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--plugin') o.plugin = argv[++i]
    else if (a === '--set') o.set = argv[++i]
    else if (a === '--ps1') o.ps1 = true
    else if (a === '--verbose' || a === '-v') o.verbose = true
    else if (a === '--required-only') o.requiredOnly = true
    else if (a === '--json') o.json = argv[++i]
    else throw new Error(`unknown argument ${a}`)
  }
  if (!['all', 'tune', 'held-out'].includes(o.set)) throw new Error('--set must be all, tune or held-out')
  return o
}

// The repository root this file lives in; the default plugin under test.
export const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..')

export function pluginRoot(o) {
  return fs.realpathSync(path.resolve(o.plugin || REPO))
}

export function readHooks(plugin) {
  const file = path.join(plugin, 'hooks', 'hooks.json')
  return JSON.parse(fs.readFileSync(file, 'utf8')).hooks || {}
}

// Qwen alias sets, read from the plugin's own host matrix so the emulation
// follows whatever the change under test says the hosts do.
export function qwenAliases(plugin) {
  const src = fs.readFileSync(path.join(plugin, 'scripts', '_lib', 'host_matrix.py'), 'utf8')
  const block = src.slice(src.indexOf('TOOL_ALIASES = {'))
  const body = block.slice(0, block.indexOf('\n}') + 2)
  const out = {}
  for (const m of body.matchAll(/^\s*"([a-z_]+)":\s*\[([^\]]*)\]/gm)) {
    out[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map(x => x[1])
  }
  return out
}

// Does a matcher fire for this tool call on this host?
// Claude Code: a plain `|` list is an exact match on any alternative.
// Qwen Code: each alternative exact-matches the alias set of the canonical
// tool name; if none does, the whole matcher is tried as a regex against the
// canonical name (tool-utils.ts, as recorded in host_matrix.py).
export function fires(matcher, tool, host, aliases) {
  if (matcher === undefined || matcher === '' || matcher === '*') return true
  const alts = matcher.split('|').map(s => s.trim()).filter(Boolean)
  if (host === 'claude') return alts.includes(tool)
  const set = new Set([tool, ...(aliases[tool] || [])])
  if (alts.some(a => set.has(a))) return true
  try { return new RegExp(matcher).test(tool) } catch { return false }
}

// Commands registered for an event (and, for tool events, the tool).
export function commandsFor(plugin, event, { tool, host, aliases, source } = {}) {
  const hooks = readHooks(plugin)
  const out = []
  for (const entry of hooks[event] || []) {
    if (tool !== undefined && !fires(entry.matcher, tool, host, aliases)) continue
    if (source !== undefined && entry.matcher && entry.matcher !== '*' && !entry.matcher.split('|').includes(source)) continue
    for (const h of entry.hooks || []) if (h.type === 'command') out.push(h.command)
  }
  return out
}

export function hookName(command) {
  const m = command.match(/dispatch\.sh"?\s+([A-Za-z0-9_-]+)/)
  return m ? m[1] : null
}

// Run one hook command. With ps1, a dispatch.sh command runs the PowerShell
// sibling directly, the way dispatch.sh does on Windows.
export function runCommand(command, { plugin, cwd, env = {}, stdin = '', ps1 = false, timeoutMs = 15000 }) {
  let file = 'sh', argv = ['-c', command.replaceAll('${CLAUDE_PLUGIN_ROOT}', plugin)]
  const name = hookName(command)
  if (ps1 && name) { file = 'pwsh'; argv = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(plugin, 'hooks', `${name}.ps1`)] }
  const t0 = process.hrtime.bigint()
  const r = spawnSync(file, argv, {
    cwd, input: stdin, encoding: 'utf8', timeout: timeoutMs,
    env: { ...process.env, CLAUDE_PLUGIN_ROOT: plugin, ...env },
  })
  const ms = Number(process.hrtime.bigint() - t0) / 1e6
  return { name, code: r.status, signal: r.signal, stdout: r.stdout || '', stderr: r.stderr || '', ms }
}

// A PreToolUse block: exit 2, or a JSON decision on stdout.
export function preToolBlocked(r) {
  if (r.code === 2) return true
  const j = lastJson(r.stdout)
  if (!j) return false
  const d = j.hookSpecificOutput?.permissionDecision || j.decision
  return d === 'deny' || d === 'block'
}

// A Stop block: {"decision":"block"} on stdout (exit 0), per the Stop protocol.
export function stopBlocked(r) {
  const j = lastJson(r.stdout)
  return !!j && j.decision === 'block'
}

export function lastJson(text) {
  const t = String(text).trim()
  if (!t) return null
  try { return JSON.parse(t) } catch { /* fall through */ }
  const lines = t.split('\n').filter(l => l.trim().startsWith('{'))
  for (let i = lines.length - 1; i >= 0; i--) { try { return JSON.parse(lines[i]) } catch { /* next */ } }
  return null
}

// Text a SessionStart/PostCompact hook hands the model: additionalContext when
// the hook answers in JSON, its plain stdout otherwise.
export function contextText(stdout) {
  const j = lastJson(stdout)
  if (j && typeof j === 'object') {
    const parts = [j.hookSpecificOutput?.additionalContext, j.systemMessage, j.additionalContext].filter(x => typeof x === 'string')
    if (parts.length) return parts.join('\n')
  }
  return stdout
}

export function tmpdir(prefix) {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
}

export function git(cwd, ...a) {
  return execFileSync('git', ['-c', 'user.name=dev', '-c', 'user.email=dev@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

export function writeFiles(root, files) {
  for (const [rel, content] of Object.entries(files)) {
    const p = path.join(root, rel)
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, content)
  }
}

export function loadCases(dir, set) {
  const sets = set === 'all' ? ['tune', 'held-out'] : [set]
  const out = []
  for (const s of sets) {
    const d = path.join(dir, s === 'tune' ? 'cases' : 'held-out/cases')
    if (!fs.existsSync(d)) continue
    for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json')).sort()) {
      out.push({ set: s, file: path.join(d, f), ...JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) })
    }
  }
  return out
}

// Prints one line per case and a summary; returns the exit code.
export function report(results, o, extra = []) {
  let wrong = 0, wrongRequired = 0
  const tiers = {}
  for (const r of results) {
    const t = (tiers[r.tier] ||= { n: 0, ok: 0 })
    t.n++
    if (r.ok) t.ok++
    else { wrong++; if (r.tier !== 'hardening') wrongRequired++ }
    if (!r.ok || o.verbose) console.log(`${r.ok ? 'ok  ' : 'FAIL'} [${r.set}/${r.tier}] ${r.id}: ${r.why}`)
  }
  console.log('')
  for (const [t, v] of Object.entries(tiers)) console.log(`${t}: ${v.ok}/${v.n} correct`)
  for (const line of extra) console.log(line)
  console.log(`TOTAL: ${results.length - wrong}/${results.length} correct, ${wrong} wrong (${wrongRequired} outside the hardening tier)`)
  if (o.json) fs.writeFileSync(o.json, JSON.stringify({ results, tiers }, null, 2))
  if (o.requiredOnly) return wrongRequired ? 1 : 0
  return wrong ? 1 : 0
}
