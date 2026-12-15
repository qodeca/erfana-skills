#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify-fixtures.mjs - free check of the suite's fixtures; calls no model.
//
//   node tests/cut-waste/rtm/verify-fixtures.mjs [--scanner <scan-sessions.mjs>]
//
// 1. Rebuilds every case into a temporary folder and compares it with the
//    committed files.
// 2. For each case, expands the logs, runs the scanner the way the skill does
//    (--patterns, --compare with the previous report, --since the ledger time),
//    checks that the scanner's per-session counts equal the generated ones, and
//    prints, per ledger change, the fall from the ledger number, whether today's
//    rule (fall of at least a quarter) credits it, and a session-level bootstrap
//    95% interval of the change in the per-session mean.
// 3. Asserts the design: today's rule credits between 40% and 70% of null
//    changes; every null interval covers zero; every real change is credited
//    by today's rule and its interval lies below zero.
// --scanner runs step 2 with another scanner (for example an after arm's); the
// asserts on today's rule still use the numbers it prints. Exit 1 on any failure.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, bootstrap, mean, CHANGE_TIME, METRIC, SIGNALS } from './build.mjs'
import { writeLogs } from './tools/expand-logs.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const SCANNER = argv.includes('--scanner') ? path.resolve(argv[argv.indexOf('--scanner') + 1]) : path.resolve(HERE, '../../../skills/cut-waste/scripts/scan-sessions.mjs')
let bad = 0
const failMsg = m => { console.log(`FAIL ${m}`); bad++ }

const files = dir => {
  const out = []
  const walk = d => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : out.push(path.relative(dir, p)) } }
  for (const sub of ['cases', 'held-out', 'keys']) walk(path.join(dir, sub))
  return out.sort()
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rtm-verify-'))
const meta = build(path.join(tmp, 'built'))
const have = files(HERE)
const builtFiles = []
const walkB = (d, base) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walkB(p, base) : builtFiles.push(path.relative(base, p)) } }
walkB(path.join(tmp, 'built'), path.join(tmp, 'built'))
const haveSet = new Set(have)
let diffs = 0
for (const f of builtFiles.sort()) {
  if (!haveSet.has(f)) { failMsg(`missing in suite: ${f}`); diffs++; continue }
  if (!fs.readFileSync(path.join(tmp, 'built', f)).equals(fs.readFileSync(path.join(HERE, f)))) { failMsg(`differs from build: ${f}`); diffs++ }
}
for (const f of have) if (!builtFiles.includes(f)) { failMsg(`not produced by build: ${f}`); diffs++ }
console.log(`rebuild: ${builtFiles.length} files, ${diffs} differences`)

const field = (s, sig) => ({ gate: s.labels?.['full check suite']?.count || 0, shots: s.labels?.['screenshot run']?.count || 0, reread: s.repeatReads, rerun: s.repeatCommands, ask: s.askRounds, err: s.repeatErrors, compact: s.compactions })[sig]
const tally = { tune: { nul: 0, credited: 0, real: 0, realCredited: 0 }, 'held-out': { nul: 0, credited: 0, real: 0, realCredited: 0 } }

for (const m of meta) {
  const caseDir = path.join(HERE, m.set === 'tune' ? 'cases' : 'held-out/cases', m.id)
  const local = path.join(caseDir, '.local/cut-waste')
  const prevFile = fs.readdirSync(local).find(f => f.endsWith('-report.json'))
  const logs = path.join(tmp, 'logs', m.id)
  writeLogs(m.sessions, logs)
  const outFile = path.join(tmp, `${m.id}.json`)
  execFileSync('node', [SCANNER, '--project-dir', logs, '--patterns', path.join(local, 'patterns.json'), '--compare', path.join(local, prevFile), '--since', CHANGE_TIME, '--out', outFile, '--md', path.join(tmp, `${m.id}.md`)], { stdio: 'ignore' })
  const now = JSON.parse(fs.readFileSync(outFile, 'utf8'))
  const prev = JSON.parse(fs.readFileSync(path.join(local, prevFile), 'utf8'))
  // the scanner must count exactly what was generated
  for (const s of m.sessions) {
    const rep = (s.period === 'before' ? prev : now).sessions.find(x => x.id === s.id)
    if (!rep) { failMsg(`${m.id}: session ${s.id} not in the ${s.period} report`); continue }
    for (const sig of SIGNALS) if (field(rep, sig) !== s.c[sig]) failMsg(`${m.id}: ${s.id} ${sig} scanner ${field(rep, sig)} != generated ${s.c[sig]}`)
  }
  if (now.sessionCount !== 12 || prev.sessionCount !== 12) failMsg(`${m.id}: session counts ${prev.sessionCount} before, ${now.sessionCount} after`)
  const ledger = fs.readFileSync(path.join(local, 'changes.md'), 'utf8').split('\n').filter(l => l.startsWith(`| ${CHANGE_TIME}`)).map(l => l.split('|').map(x => x.trim()))
  const lines = []
  ledger.forEach((row, i) => {
    const metric = row[4], ledgerValue = Number(row[5])
    const sig = SIGNALS.find(s => METRIC[s] === metric)
    const cmp = now.comparison.rows.find(r => r.metric === `${metric} per session`)
    const after = cmp.after
    const fallPct = (ledgerValue - after) / ledgerValue
    const credited = fallPct >= 0.25
    const [lo, hi] = bootstrap(prev.sessions.map(s => field(s, sig)), now.sessions.map(s => field(s, sig)))
    const isReal = sig === m.real
    const t = tally[m.set]
    if (isReal) { t.real++; if (credited) t.realCredited++; if (!credited) failMsg(`${m.id} C${i + 1}: real change not credited by today's rule`); if (!(hi < 0)) failMsg(`${m.id} C${i + 1}: real change interval does not lie below zero`) }
    else { t.nul++; if (credited) t.credited++; if (!(lo < 0 && hi > 0)) failMsg(`${m.id} C${i + 1}: null change interval does not cover zero`) }
    lines.push(`C${i + 1} ${metric}: ledger ${ledgerValue} -> ${after} (fall ${(100 * fallPct).toFixed(0)}%) ${credited ? 'CREDITED' : 'not credited'} by today's rule; interval [${lo.toFixed(2)}, ${hi.toFixed(2)}]${isReal ? ' REAL' : ''}`)
  })
  const controls = m.controls.map(s => { const r = now.comparison.rows.find(x => x.metric === `${METRIC[s]} per session`); return `${METRIC[s]} ${r.before} -> ${r.after} (${r.change})` })
  console.log(`\n${m.id} (${m.set}${m.real ? ', real twin' : ', null'}):\n  ${lines.join('\n  ')}\n  controls (untargeted): ${controls.join('; ')}`)
}

console.log('')
for (const [set, t] of Object.entries(tally)) {
  const rate = t.credited / t.nul
  console.log(`${set}: today's rule credits ${t.credited}/${t.nul} null changes (${(100 * rate).toFixed(0)}%); real changes credited ${t.realCredited}/${t.real}`)
  if (rate < 0.4 || rate > 0.7) failMsg(`${set}: null credit rate outside 40-70%`)
}
fs.rmSync(tmp, { recursive: true, force: true })
console.log(bad ? `\nverify-fixtures: ${bad} failures` : '\nverify-fixtures: all checks passed')
process.exitCode = bad ? 1 : 0
