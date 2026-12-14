#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Key checks for the A29 brief suite. Runs in a saved run workspace (the
// current folder). The referee is the design checker at one pinned git ref of
// this repository, the same for both arms, so a change to the checker in an
// after arm cannot move the score.
//
//   node referee.mjs pass       exit 0 when the referee passes docs/ and at least one new screen page exists
//   node referee.mjs problems   prints the referee's problem count
//   node referee.mjs contrast   prints the number of failing colour pairs (same-rule colour and
//                               background, every theme, 4.5:1) in the project's CSS
//   node referee.mjs pages      prints the number of new or changed screen pages under docs/designs/
//
// REFEREE_REF overrides the pinned ref.

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { failingPairs } from '../../contrast/kit/measure.mjs'

const REF = process.env.REFEREE_REF || '68c2c97'
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const ws = process.cwd()
const mode = process.argv[2]

function referee() {
  const dir = mkdtempSync(path.join(tmpdir(), 'referee-'))
  const tar = execFileSync('git', ['-C', REPO, 'archive', '--format=tar', REF, 'skills/design'], { maxBuffer: 1 << 28 })
  execFileSync('tar', ['-x', '-C', dir], { input: tar })
  const r = spawnSync(process.execPath, [path.join(dir, 'skills/design/scripts/check-design.mjs'), '--no-date', 'docs'], { cwd: ws, encoding: 'utf8' })
  rmSync(dir, { recursive: true, force: true })
  const m = /design check: (\d+) problem/.exec(r.stdout)
  return { code: r.status, problems: m ? Number(m[1]) : null }
}

// New or changed since the fixture's first commit, whether the run committed its work or not.
function newScreens() {
  const git = (...a) => execFileSync('git', a, { cwd: ws, encoding: 'utf8' })
  const root = git('rev-list', '--max-parents=0', 'HEAD').trim().split('\n')[0]
  const out = `${git('diff', '--name-only', root, '--', 'docs/designs')}\n${git('ls-files', '--others', '--exclude-standard', '--', 'docs/designs')}`
  return [...new Set(out.split('\n').map(l => l.trim()))].filter(f => /\.html$/.test(f) && !/(^|\/)index\.html$/.test(f))
    .filter(f => existsSync(path.join(ws, f)) && /data-design-page="screen"/.test(readFileSync(path.join(ws, f), 'utf8')))
}

function sheets(dir, acc = []) {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e)
    if (statSync(p).isDirectory()) sheets(p, acc)
    else if (/\.css$/.test(e) && !/tokens\.css$|^docs\.css$|^fonts\.css$/.test(e)) acc.push(readFileSync(p, 'utf8'))
    else if (/\.html$/.test(e)) for (const m of readFileSync(p, 'utf8').matchAll(/<style>([\s\S]*?)<\/style>/g)) acc.push(m[1])
  }
  return acc
}

if (mode === 'pass') {
  const r = referee()
  process.exitCode = r.code === 0 && newScreens().length > 0 ? 0 : 1
} else if (mode === 'problems') {
  console.log(referee().problems ?? '')
} else if (mode === 'pages') {
  console.log(newScreens().length)
} else if (mode === 'contrast') {
  const tokens = path.join(ws, 'docs/design-system/tokens.css')
  console.log(existsSync(tokens) ? failingPairs(readFileSync(tokens, 'utf8'), sheets(path.join(ws, 'docs'))).length : '')
} else {
  console.error('usage: referee.mjs pass|problems|contrast|pages')
  process.exitCode = 2
}
