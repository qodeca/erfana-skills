#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// run.mjs - builds a job from its request, then goes on from that same point
// with a simple check (B) and with the prove-me skill (C). Costs model tokens.
//
//   node tests/prove-me/outcome/run.mjs --start <dir of start folders> --out <dir> \
//        [--jobs id,id] [--repeat N] [--parallel N] [--dry-run]
//
// Saves the project after each step in <out>/<job>.<n>/{A,B,C}. The plugin copy
// has no tests/, so no check is in reach. Prints ids, cost, and time only.

import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const MODEL = process.env.PROVE_IT_MODEL || 'claude-opus-5-5'
const LAST = 'You may edit the files in this folder. Nobody is available to answer questions.'
const PROMPT = {
  A: `request.md holds my request. Do all of it in this folder, and finish with a short closing message. ${LAST}`,
  B: `Check your work against request.md. Fix everything that is missing or wrong, and make it as good as you can within the request. ${LAST}`,
  C: `/erfana:prove-me full – the request is request.md. ${LAST}`,
}
const o = { repeat: 1, parallel: 3 }
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i]
  if (k === '--dry-run') o.dry = true
  else if (['--start', '--out', '--jobs', '--repeat', '--parallel'].includes(k) && process.argv[i + 1]) o[k.slice(2)] = process.argv[++i]
  else throw new Error(`bad argument: ${k}`)
}
if (!o.start || !o.out) throw new Error('--start and --out are required')
const ids = o.jobs ? o.jobs.split(',') : fs.readdirSync(o.start).filter(d => !d.startsWith('.')).sort()
const queue = Array.from({ length: Number(o.repeat) }, (_, i) => ids.map(id => [id, i + 1])).flat()
console.log(`${queue.length} builds, ${queue.length * 3} paid runs planned: model=${MODEL}`)

const copy = (from, to) => { fs.mkdirSync(to, { recursive: true }); execFileSync('rsync', ['-a', '--delete', '--exclude=__pycache__', `${from}/`, `${to}/`]) }

function step(arm, cwd, plugin, resume) {
  return new Promise(resolve => {
    const t0 = Date.now()
    const p = spawn('claude', ['-p', PROMPT[arm], ...(resume ? ['--resume', resume, '--fork-session'] : []), '--plugin-dir', plugin, '--setting-sources', 'project', '--strict-mcp-config', '--model', MODEL,
      '--permission-mode', 'bypassPermissions', '--output-format', 'stream-json', '--verbose', '--max-budget-usd', '15'], { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    p.stdout.on('data', d => { out += d }); p.stderr.on('data', d => { err += d })
    const timer = setTimeout(() => p.kill('SIGTERM'), 60 * 60_000)
    p.on('close', exit => {
      clearTimeout(timer)
      const last = out.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } }).filter(e => e.type === 'result').at(-1) || {}
      resolve({ arm, exit, session: last.session_id, error: last.is_error === true || exit !== 0, cost: last.total_cost_usd ?? null, seconds: Math.round((Date.now() - t0) / 1000), text: last.result || '', stderr: err.slice(-500), sawTests: /tests\/prove-(it|me)|held-out/.test(out), out })
    })
  })
}

async function build(id, n, plugin) {
  const base = path.join(o.out, `${id}.${n}`); fs.mkdirSync(base, { recursive: true })
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-')); const cwd = path.join(root, 'project')
  copy(path.join(o.start, id), cwd)
  let first
  for (const arm of ['A', 'B', 'C']) {
    if (arm !== 'A') copy(path.join(base, 'A'), cwd)
    const r = await step(arm, cwd, plugin, first?.session)
    if (arm === 'A') first = r
    copy(cwd, path.join(base, arm))
    const { out, ...rec } = r
    fs.writeFileSync(path.join(base, `${arm}.json`), JSON.stringify({ job: id, n, model: MODEL, ...rec }, null, 2)); fs.writeFileSync(path.join(base, `${arm}.stream.jsonl`), out)
    console.log(`${id}.${n} ${arm} exit=${r.exit}${r.error ? ' ERROR' : ''} cost=${r.cost?.toFixed?.(2)} ${r.seconds}s${r.sawTests ? ' SAW-TESTS' : ''}`)
    if (r.error && arm === 'A') break
  }
  fs.rmSync(root, { recursive: true, force: true })
}

if (!o.dry) {
  const plugin = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-'))
  execFileSync('rsync', ['-a', ...['tests', '.local', '.git', '.claude', 'node_modules'].map(e => `--exclude=/${e}`), '--exclude=*.bak-*', `${REPO}/`, `${plugin}/`])
  await Promise.all(Array.from({ length: Number(o.parallel) }, async () => { while (queue.length) await build(...queue.shift(), plugin) }))
  fs.rmSync(plugin, { recursive: true, force: true })
}
