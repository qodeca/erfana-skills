#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// lock.mjs - hash-locks eval suites before any scored run, and checks the lock.
//
//   node tests/agents/lock.mjs --write <suite-dir> [<suite-dir> ...]
//   node tests/agents/lock.mjs --check <suite-dir> [<suite-dir> ...]
//
// --write records the SHA-256 of every file in the suite (cases, keys,
// PREREG.md, suite.json, prompt) in <suite>/LOCKED.sha256 and refuses to
// overwrite an existing lock. --check exits 1 if any file was added, removed,
// or changed since the lock. Results and run output are not part of a suite.

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const [mode, ...dirs] = process.argv.slice(2)
if (!['--write', '--check'].includes(mode) || !dirs.length) { console.error('usage: lock.mjs --write|--check <suite-dir> ...'); process.exit(2) }

function hashes(dir) {
  const out = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).forEach(e => {
    const p = path.join(d, e.name)
    const rel = path.relative(dir, p)
    if (e.isDirectory()) { if (!['__pycache__', 'node_modules', '.git'].includes(e.name)) walk(p); return }
    if (rel === 'LOCKED.sha256' || /(^|\/)results?-.*\.md$/.test(rel) || /\.DS_Store$/.test(rel)) return
    out.push(`${crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')}  ${rel}`)
  })
  walk(dir)
  return out
}

let bad = 0
for (const d of dirs) {
  const lock = path.join(d, 'LOCKED.sha256')
  const now = hashes(d)
  if (mode === '--write') {
    if (fs.existsSync(lock)) { console.error(`${d}: already locked; a lock is never overwritten`); bad++; continue }
    fs.writeFileSync(lock, now.join('\n') + '\n')
    console.log(`${d}: locked ${now.length} files`)
    continue
  }
  if (!fs.existsSync(lock)) { console.log(`${d}: NOT LOCKED`); bad++; continue }
  const was = fs.readFileSync(lock, 'utf8').trim().split('\n')
  const a = new Set(was), b = new Set(now)
  const diff = [...was.filter(x => !b.has(x)).map(x => `- ${x}`), ...now.filter(x => !a.has(x)).map(x => `+ ${x}`)]
  if (diff.length) { console.log(`${d}: MISMATCH\n  ${diff.join('\n  ')}`); bad++ } else console.log(`${d}: ok (${now.length} files match)`)
}
process.exit(bad ? 1 : 0)
