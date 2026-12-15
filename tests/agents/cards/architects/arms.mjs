#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Runs the A14 suite's two arms, interleaved in random order. Each case runs:
//   before    – once per repeat at --before-ref, no design_seed line;
//   after-s1  – at --after-ref with design_seed "simplest that works";
//   after-s2  – at --after-ref with design_seed "most reversible";
//   after-s3  – at --after-ref with design_seed "scale-first".
// Every job is a separate headless session (independent designs). For each job
// this script renders the case prompt, writes a one-case suite in a temp folder
// (the agent differs by case) and calls tests/agents/run.mjs, so records,
// logs and workspaces land in --runs exactly as run.mjs writes them. Jobs are
// shuffled within each repeat round; the order is appended to <runs>/order.json.
// Costs model tokens unless --dry-run.
//
//   node arms.mjs --runs <dir> --before-ref <ref> --after-ref <ref> [--set tune|held-out]
//        [--repeat N] [--cases id,id] [--arms before,after] [--parallel N] [--dry-run]

import { spawn } from 'node:child_process'
import { randomInt } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../../..')
const RUN = path.join(REPO, 'tests/agents/run.mjs')
const suite = JSON.parse(fs.readFileSync(path.join(HERE, 'suite.json'), 'utf8'))

/** The prompt a case gets; seed null means no design_seed line (the before arm). */
export function renderPrompt(key, seed) {
  const tpl = fs.readFileSync(path.join(HERE, key.agent.endsWith('solution-architect') ? 'prompt-solution.md' : 'prompt-technical.md'), 'utf8')
  return tpl.replace('{{BRIEF}}', key.brief).replace('{{CONSTRAINTS}}', key.constraints)
    .replace('{{SEED}}\n', seed ? `design_seed: "${seed}"\n` : '')
}

export const LABELS = [{ arm: 'before', label: 'before', seed: null }, ...suite.seeds.map((s, i) => ({ arm: 'after', label: `after-s${i + 1}`, seed: s }))]

function shuffle(xs) {
  for (let i = xs.length - 1; i > 0; i--) { const j = randomInt(i + 1); [xs[i], xs[j]] = [xs[j], xs[i]] }
  return xs
}

function oneCaseSuite(ctx, id, key, seed) {
  const { set, casesDir } = ctx
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a14-suite-'))
  const sub = set === 'tune' ? 'cases' : 'held-out/cases'
  fs.cpSync(path.join(casesDir, id), path.join(dir, sub, id), { recursive: true })
  fs.writeFileSync(path.join(dir, sub, id, '_prompt.md'), renderPrompt(key, seed))
  fs.writeFileSync(path.join(dir, 'suite.json'), JSON.stringify({ agent: key.agent, model: suite.model, budget_usd: suite.budget_usd, timeout_min: suite.timeout_min, disallowed_tools: suite.disallowed_tools }))
  return dir
}

function runJob(ctx, job) {
  const { set, refs, RUNS } = ctx
  return new Promise(resolve => {
    const tmp = oneCaseSuite(ctx, job.case, job.key, job.seed)
    const p = spawn(process.execPath, [RUN, '--suite', tmp, '--ref', refs[job.arm], '--label', job.label, '--out', RUNS, '--set', set, '--cases', job.case, '--repeat', String(job.rep), '--parallel', '1'], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', d => { out += d })
    p.on('close', code => { fs.rmSync(tmp, { recursive: true, force: true }); resolve({ code, out }) })
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d }
  const RUNS = path.resolve(opt('--runs', ''))
  const set = opt('--set', 'tune')
  const repeat = Number(opt('--repeat', '1'))
  const parallel = Number(opt('--parallel', '4'))
  const arms = opt('--arms', 'before,after').split(',')
  const dry = argv.includes('--dry-run')
  const refs = { before: opt('--before-ref'), after: opt('--after-ref') }
  if (!opt('--runs')) throw new Error('--runs is required')
  for (const a of arms) if (!refs[a] && !dry) throw new Error(`--${a}-ref is required`)
  
  const casesDir = path.join(HERE, set === 'tune' ? 'cases' : 'held-out/cases')
  const keysDir = path.join(HERE, set === 'tune' ? 'keys' : 'held-out/keys')
  const ids = opt('--cases') ? opt('--cases').split(',') : fs.readdirSync(casesDir).filter(d => !d.startsWith('.')).sort()
  const ctx = { set, casesDir, refs, RUNS }
  const orderFile = path.join(RUNS, 'order.json')
  if (!dry) fs.mkdirSync(RUNS, { recursive: true })
  const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf8')) : []
  let planned = 0
  for (let rep = 1; rep <= repeat; rep++) {
    const jobs = shuffle(ids.flatMap(id => {
      const key = JSON.parse(fs.readFileSync(path.join(keysDir, `${id}.json`), 'utf8'))
      return LABELS.filter(l => arms.includes(l.arm)).map(l => ({ ...l, case: id, key, rep }))
    }).filter(j => !fs.existsSync(path.join(RUNS, `${j.case}.${j.label}.${j.rep}.json`))))
    planned += jobs.length
    console.log(`round ${rep}: ${jobs.length} paid runs planned (${set})`)
    if (dry) { for (const j of jobs) console.log(`  ${j.case} ${j.label}${j.seed ? ` (${j.seed})` : ''}`); continue }
    const queue = [...jobs]
    await Promise.all(Array.from({ length: parallel }, async () => {
      while (queue.length) {
        const j = queue.shift()
        const entry = { round: rep, set, case: j.case, label: j.label, seed: j.seed, ref: refs[j.arm], startedAt: new Date().toISOString() }
        order.push(entry)
        const r = await runJob(ctx, j)
        entry.finishedAt = new Date().toISOString()
        entry.exit = r.code
        fs.writeFileSync(orderFile, JSON.stringify(order, null, 2))
        process.stdout.write(r.out.split('\n').filter(l => /exit=/.test(l)).join('\n') + '\n')
      }
    }))
  }
  console.log(`${planned} runs ${dry ? 'would run' : 'done'}; order in ${orderFile}`)
}
