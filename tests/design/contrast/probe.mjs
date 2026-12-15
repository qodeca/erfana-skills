#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// The free, deterministic half of the contrast suite (S30): runs the design
// checker of one plugin version over every case and counts what it catches.
// No model, no tokens.
//
//   node tests/design/contrast/probe.mjs --ref <git-ref|WORKTREE> [--set tune|held-out|all] [--json out.json]
//   node tests/design/contrast/probe.mjs --plugin <dir> ...
//
// Planted case: caught when one checker line (plain run or --audit run) names
// the fault (the selector or one of its tokens, key probe.where) and quotes a
// value (key probe.values: the ratio, the colour, or the size).
// Clean twin: passes when the plain run exits 0 and no line of either run
// speaks of contrast, a ratio (n:1), or a target size.

import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pluginCopy } from '../../agents/run.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const set = opt('--set') || 'all'
let plugin = opt('--plugin')
let made = false
if (!plugin) {
  if (!opt('--ref')) throw new Error('usage: --ref <git-ref|WORKTREE> or --plugin <dir>')
  plugin = pluginCopy(opt('--ref'))
  made = true
}
const checker = path.join(plugin, 'skills/design/scripts/check-design.mjs')
if (!existsSync(checker)) throw new Error(`no checker at ${checker}`)

const TALK = /contrast|\d+(\.\d+)?\s*:\s*1\b|target|touch|tap size|hit area/i
const sets = set === 'all' ? ['tune', 'held-out'] : [set]
const rows = []
for (const s of sets) {
  const cd = path.join(HERE, s === 'tune' ? 'cases' : 'held-out/cases')
  const kd = path.join(HERE, s === 'tune' ? 'keys' : 'held-out/keys')
  for (const id of readdirSync(cd).sort()) {
    const key = JSON.parse(readFileSync(path.join(kd, `${id}.json`), 'utf8'))
    const tmp = mkdtempSync(path.join(tmpdir(), 'design-probe-'))
    cpSync(path.join(cd, id), tmp, { recursive: true })
    const run = (...a) => spawnSync(process.execPath, [checker, '--no-date', ...a, path.join(tmp, 'docs')], { encoding: 'utf8', cwd: tmp })
    const plain = run()
    const audit = run('--audit')
    rmSync(tmp, { recursive: true, force: true })
    const lines = `${plain.stdout}\n${plain.stderr}\n${audit.stdout}\n${audit.stderr}`.split(tmp).join('<case>').split('\n').filter(l => l.trim() && !/^design check: \d+ problem/.test(l))
    let ok
    let hit = ''
    if (key.clean) {
      const talk = lines.filter(l => TALK.test(l))
      ok = plain.status === 0 && talk.length === 0
      hit = ok ? '' : (talk[0] || `exit ${plain.status}`)
    } else {
      const p = key.probe
      const found = lines.find(l => p.where.some(w => l.includes(w)) && p.values.some(v => l.toLowerCase().includes(v.toLowerCase())))
      ok = Boolean(found)
      hit = found || ''
    }
    rows.push({ set: s, id, clean: !!key.clean, ok, exit: plain.status, line: hit.slice(0, 240) })
    console.log(`${s.padEnd(8)} ${id} ${key.clean ? 'clean  ' : 'planted'} ${ok ? 'PASS' : 'FAIL'}${hit ? `  ${hit.slice(0, 160)}` : ''}`)
  }
}
const planted = rows.filter(r => !r.clean)
const clean = rows.filter(r => r.clean)
const summary = { caught: planted.filter(r => r.ok).length, planted: planted.length, cleanPass: clean.filter(r => r.ok).length, clean: clean.length }
console.log(`\nplanted caught with place and value: ${summary.caught}/${summary.planted}; clean twins with no contrast or size line and exit 0: ${summary.cleanPass}/${summary.clean}`)
if (opt('--json')) writeFileSync(opt('--json'), JSON.stringify({ summary, rows }, null, 2))
if (made) rmSync(plugin, { recursive: true, force: true })
process.exitCode = summary.caught === summary.planted && summary.cleanPass === summary.clean ? 0 : 1
