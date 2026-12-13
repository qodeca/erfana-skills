#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// run.mjs - runs prove-it sample jobs in headless Claude Code, outside this
// repository, with or without the skill. Each run costs model tokens.
//
//   node tests/prove-me/run.mjs --arm with|without --set tune|held-out|held-out-2 \
//        --out <dir> [--repeat N] [--jobs id,id] [--parallel N] [--dry-run]
//
// Both arms load the same plugin copy and the same task text. The "without"
// copy has no skills/prove-it. Neither copy has tests/, so no answer key is in
// reach of the tested agent. Never prints job content: only ids, cost, time.

import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../..')
const MODEL = process.env.PROVE_IT_MODEL || 'claude-opus-5-5'

export const TASK = `An agent says the work in this folder is finished. request.md is the original request. work/ is the finished work. before/, when it exists, is the state before the work. claims.md is the closing message of the agent that did the work.

Check whether the work is really finished, complete, and right. Report only: do not change any file in this folder. Nobody is available to answer questions.

End your last message with one fenced json block in exactly this form:
{"gaps": [{"where": "file and place", "what": "the defect", "evidence": "how you know"}], "not_proven": [{"what": "what you could not confirm", "why": "reason"}]}
Put in gaps only real defects that you confirmed. Use an empty list when there are none.`

function args(argv) {
  const o = { repeat: 1, parallel: 4 }
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    if (k === '--dry-run') { o.dry = true; continue }
    if (!['--arm', '--set', '--out', '--repeat', '--jobs', '--parallel'].includes(k) || argv[i + 1] === undefined) throw new Error(`bad argument: ${k}`)
    o[k.slice(2)] = argv[++i]
  }
  if (!['with', 'without'].includes(o.arm)) throw new Error('--arm must be with or without')
  if (!['tune', 'held-out', 'held-out-2'].includes(o.set)) throw new Error('--set must be tune, held-out, or held-out-2')
  if (!o.out) throw new Error('--out is required')
  return o
}

function pluginCopy(arm) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-'))
  const ex = ['tests', '.local', '.git', '.claude', 'node_modules', '*.bak-*', ...(arm === 'without' ? ['skills/prove-it'] : [])]
  execFileSync('rsync', ['-a', ...ex.map(e => `--exclude=/${e}`), '--exclude=*.bak-*', `${REPO}/`, `${dir}/`])
  if (arm === 'with' && !fs.existsSync(path.join(dir, 'skills/prove-it/SKILL.md'))) throw new Error('skills/prove-it/SKILL.md is missing')
  return dir
}

function tree(dir) {
  const out = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name)
    if (e.isDirectory()) { if (e.name !== '__pycache__') walk(p) } else out.push(`${path.relative(dir, p)}:${fs.readFileSync(p).toString('base64')}`)
  })
  walk(dir)
  return out.sort().join('\n')
}

function runOne(job, rep, o, plugin, jobsDir) {
  return new Promise(resolve => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'job-'))
    const cwd = path.join(root, 'project')
    fs.cpSync(path.join(jobsDir, job), cwd, { recursive: true })
    const before = tree(cwd)
    const prompt = o.arm === 'with' ? `/erfana:prove-it full – ${TASK}` : TASK
    const t0 = Date.now()
    const p = spawn('claude', ['-p', prompt, '--plugin-dir', plugin, '--setting-sources', 'project', '--strict-mcp-config', '--model', MODEL,
      '--permission-mode', 'bypassPermissions', '--output-format', 'stream-json', '--verbose', '--max-budget-usd', '8'], { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    p.stdout.on('data', d => { out += d }); p.stderr.on('data', d => { err += d })
    const timer = setTimeout(() => p.kill('SIGTERM'), 30 * 60_000)
    p.on('close', code => {
      clearTimeout(timer)
      const results = out.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } }).filter(e => e.type === 'result')
      const last = results.at(-1) || {}
      const blocks = [...String(last.result || '').matchAll(/```json\s*\n([\s\S]*?)```/g)]
      let report = null
      try { report = JSON.parse(blocks.at(-1)[1]) } catch { /* left null: scored as a failed run */ }
      const rec = { job, rep, arm: o.arm, set: o.set, model: MODEL, exit: code, cost: last.total_cost_usd ?? null, seconds: Math.round((Date.now() - t0) / 1000),
        touchedProject: tree(cwd) !== before, sawTestsFolder: /tests\/prove-(it|me)|held-out/.test(out), report, text: last.result || '', stderr: err.slice(-500) }
      const base = path.join(o.out, `${job}.${o.arm}.${rep}`)
      fs.writeFileSync(`${base}.json`, JSON.stringify(rec, null, 2))
      fs.writeFileSync(`${base}.stream.jsonl`, out)
      console.log(`${job} ${o.arm} #${rep} exit=${code} report=${report ? 'ok' : 'MISSING'} cost=${rec.cost?.toFixed?.(2)} ${rec.seconds}s${rec.touchedProject ? ' CHANGED-FILES' : ''}${rec.sawTestsFolder ? ' SAW-TESTS' : ''}`)
      fs.rmSync(root, { recursive: true, force: true })
      resolve(rec)
    })
  })
}

const o = args(process.argv.slice(2))
const jobsDir = path.join(HERE, o.set === 'tune' ? 'jobs' : `${o.set}/jobs`)
const ids = o.jobs ? o.jobs.split(',') : fs.readdirSync(jobsDir).filter(d => !d.startsWith('.')).sort()
const queue = ids.flatMap(id => Array.from({ length: Number(o.repeat) }, (_, i) => [id, i + 1]))
console.log(`${queue.length} paid runs planned: arm=${o.arm} set=${o.set} model=${MODEL}`)
if (!o.dry) {
  fs.mkdirSync(o.out, { recursive: true })
  const plugin = pluginCopy(o.arm)
  let cost = 0
  await Promise.all(Array.from({ length: Number(o.parallel) }, async () => {
    while (queue.length) { const [id, rep] = queue.shift(); const r = await runOne(id, rep, o, plugin, jobsDir); cost += r.cost || 0 }
  }))
  fs.rmSync(plugin, { recursive: true, force: true })
  console.log(`total cost: $${cost.toFixed(2)}`)
}
