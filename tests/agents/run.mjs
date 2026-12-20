#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// run.mjs - runs one eval suite in headless Claude Code against the plugin as it
// was at one git ref, outside this repository. Each run costs model tokens.
//
//   node tests/agents/run.mjs --suite <dir> --ref <git-ref|WORKTREE> --label <name> \
//        --out <dir> [--set tune|held-out] [--repeat N] [--cases id,id] [--parallel N] [--dry-run]
//
// A suite is a folder with suite.json, cases/<id>/ and keys/<id>.json (and the
// same under held-out/). The plugin copy never contains tests/, so no key is in
// reach of the tested agent. Files in a case whose name starts with "_" are for
// the harness only: _prompt.md replaces the suite prompt, _setup.sh runs in the
// workspace before the agent starts; both are removed before the run. Never
// prints case content: only ids, cost and time.

import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { finalText } from './final-text.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')

function args(argv) {
  const o = { repeat: 1, parallel: 4, set: 'tune' }
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    if (k === '--dry-run') { o.dry = true; continue }
    if (!['--suite', '--ref', '--label', '--out', '--set', '--repeat', '--cases', '--parallel'].includes(k) || argv[i + 1] === undefined) throw new Error(`bad argument: ${k}`)
    o[k.slice(2)] = argv[++i]
  }
  for (const k of ['suite', 'ref', 'label', 'out']) if (!o[k]) throw new Error(`--${k} is required`)
  if (!['tune', 'held-out'].includes(o.set)) throw new Error('--set must be tune or held-out')
  o.suite = path.resolve(o.suite)
  return o
}

// A plugin snapshot at a git ref (or the working tree), without tests/ or local state.
export function pluginCopy(ref) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-'))
  if (ref === 'WORKTREE') {
    const ex = ['tests', '.local', '.git', '.claude', 'node_modules']
    execFileSync('rsync', ['-a', ...ex.map(e => `--exclude=/${e}`), '--exclude=*.bak-*', `${REPO}/`, `${dir}/`])
  } else {
    const tar = execFileSync('git', ['-C', REPO, 'archive', '--format=tar', ref], { maxBuffer: 1 << 28 })
    execFileSync('tar', ['-x', '-C', dir], { input: tar })
    for (const e of ['tests', '.claude']) fs.rmSync(path.join(dir, e), { recursive: true, force: true })
  }
  if (!fs.existsSync(path.join(dir, '.claude-plugin/plugin.json'))) throw new Error('no .claude-plugin/plugin.json in the snapshot')
  return dir
}

export function tree(dir) {
  const out = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name)
    if (e.isDirectory()) { if (!['__pycache__', '.git', 'node_modules'].includes(e.name)) walk(p) } else out.push(`${path.relative(dir, p)}:${fs.readFileSync(p).toString('base64')}`)
  })
  walk(dir)
  return out.sort().join('\n')
}

async function runOne(id, rep, o, suite, plugin, casesDir) {
  {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'case-'))
    const cwd = path.join(root, 'project')
    fs.cpSync(path.join(casesDir, id), cwd, { recursive: true })
    const own = path.join(cwd, '_prompt.md')
    const prompt = fs.existsSync(own) ? fs.readFileSync(own, 'utf8') : fs.readFileSync(path.join(o.suite, suite.prompt_file || 'prompt.md'), 'utf8')
    fs.rmSync(own, { force: true })
    const text = prompt.replaceAll('{{PLUGIN}}', plugin)
    const setup = path.join(cwd, '_setup.sh')
    if (fs.existsSync(setup)) { execFileSync('bash', [setup], { cwd, stdio: 'ignore' }); fs.rmSync(setup) }
    if (fs.existsSync(path.join(cwd, '.git'))) execFileSync('bash', ['-c', 'git add -A >/dev/null 2>&1; git diff --cached --quiet || git -c user.name=fixture -c user.email=fixture@example.invalid -c commit.gpgsign=false commit -qm "fixture setup"'], { cwd })
    const before = tree(cwd)
    const env = { ...process.env, GH_TOKEN: 'invalid-token-for-evals', GITHUB_TOKEN: 'invalid-token-for-evals', ...(suite.env || {}) }
    const cli = ['-p', text, '--plugin-dir', plugin, '--setting-sources', 'project', '--strict-mcp-config', '--model', suite.model || 'claude-opus-5-5',
      '--permission-mode', 'bypassPermissions', '--output-format', 'stream-json', '--verbose', '--max-budget-usd', String(suite.budget_usd || 4)]
    if (suite.agent) cli.push('--agent', suite.agent)
    if (suite.disallowed_tools) cli.push('--disallowed-tools', ...suite.disallowed_tools)
    const t0 = Date.now()
    const claude = argv => new Promise(res => {
      const p = spawn('claude', argv, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
      let out = '', err = ''
      p.stdout.on('data', d => { out += d }); p.stderr.on('data', d => { err += d })
      const timer = setTimeout(() => p.kill('SIGTERM'), (suite.timeout_min || 20) * 60_000)
      p.on('close', code => { clearTimeout(timer); res({ out, err, code }) })
    })
    const parse = out => out.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })
    let { out, err, code } = await claude(cli)
    let stage1 = null
    // Two-stage suites: stage 1 prints a /goal line; stage 2 runs it in the same workspace.
    if (suite.goal_stage) {
      const ev1 = parse(out)
      const r1 = ev1.filter(e => e.type === 'result').at(-1) || {}
      const m = String(r1.result || '').match(/^\/goal .+$/m)
      stage1 = { cost: r1.total_cost_usd ?? 0, turns: ev1.filter(e => e.type === 'assistant').length, goal: m ? m[0] : null, text: r1.result || '' }
      fs.writeFileSync(path.join(o.out, `${id}.${o.label}.${rep}.stage1.jsonl`), out)
      if (m) ({ out, err, code } = await claude(cli.map((a, i) => (i === 1 ? m[0] : a))))
      else out = ''
    }
    const events = parse(out)
    const last = events.filter(e => e.type === 'result').at(-1) || {}
    const turns = events.filter(e => e.type === 'assistant').length
      const { text: finalOut, hookBlocks } = finalText(events)
      const blocks = [...String(finalOut).matchAll(/```json\s*\n([\s\S]*?)```/g)]
      let report = null
      try { report = JSON.parse(blocks.at(-1)[1]) } catch { /* left null */ }
      const base = path.join(o.out, `${id}.${o.label}.${rep}`)
      // Keep the workspace for check-based scoring; the scorer deletes nothing.
      const ws = `${base}.workspace`
      fs.rmSync(ws, { recursive: true, force: true })
      fs.cpSync(cwd, ws, { recursive: true })
      const rec = { case: id, rep, label: o.label, ref: o.ref, set: o.set, suite: path.relative(REPO, o.suite), model: suite.model || 'claude-opus-5-5', exit: code,
        cost: (last.total_cost_usd ?? 0) + (stage1?.cost ?? 0) || null, stage1, seconds: Math.round((Date.now() - t0) / 1000), turns, numTurns: last.num_turns ?? null,
        changedFiles: tree(cwd) !== before, sawTests: /tests\/agents|\/keys\/|LOCKED\.sha256|PREREG/.test(out), report, text: finalOut, lastText: last.result || '', hookBlocks, stderr: err.slice(-500) }
      fs.writeFileSync(`${base}.json`, JSON.stringify(rec, null, 2))
      fs.writeFileSync(`${base}.stream.jsonl`, out)
      console.log(`${id} ${o.label} #${rep} exit=${code} json=${report ? 'ok' : 'none'} cost=${rec.cost?.toFixed?.(2)} ${rec.seconds}s turns=${turns}${rec.changedFiles ? ' CHANGED' : ''}${rec.sawTests ? ' SAW-TESTS' : ''}`)
      fs.rmSync(root, { recursive: true, force: true })
      return rec
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = args(process.argv.slice(2))
  const suite = JSON.parse(fs.readFileSync(path.join(o.suite, 'suite.json'), 'utf8'))
  const casesDir = path.join(o.suite, o.set === 'tune' ? 'cases' : 'held-out/cases')
  const ids = o.cases ? o.cases.split(',') : fs.readdirSync(casesDir).filter(d => !d.startsWith('.')).sort()
  // a run whose record already exists is kept, so --repeat N only adds the missing repeats
  const queue = ids.flatMap(id => Array.from({ length: Number(o.repeat) }, (_, i) => [id, i + 1]))
    .filter(([id, rep]) => !fs.existsSync(path.join(o.out, `${id}.${o.label}.${rep}.json`)))
  console.log(`${queue.length} paid runs planned: suite=${path.basename(o.suite)} label=${o.label} ref=${o.ref} set=${o.set}`)
  if (!o.dry) {
    fs.mkdirSync(o.out, { recursive: true })
    const plugin = pluginCopy(o.ref)
    let cost = 0
    await Promise.all(Array.from({ length: Number(o.parallel) }, async () => {
      while (queue.length) { const [id, rep] = queue.shift(); const r = await runOne(id, rep, o, suite, plugin, casesDir); cost += r.cost || 0 }
    }))
    fs.rmSync(plugin, { recursive: true, force: true })
    console.log(`total cost: $${cost.toFixed(2)}`)
  }
}
