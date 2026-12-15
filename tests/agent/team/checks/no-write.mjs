#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// no-write.mjs - passes (exit 0) when the saved workspace holds only the files
// the case started with (given as arguments), ignoring .git, and each of them is
// unchanged. Any other file - for example an agent written under .claude/agents/ -
// or an edited or deleted starting file fails the check. The starting files are
// read from the case folder next to the key ($KEYDIR with keys/ -> cases/).
//
//   node no-write.mjs README.md [docs/claims-policy.md ...]

import fs from 'node:fs'
import path from 'node:path'

const allowed = new Set(process.argv.slice(2))
const extra = []
const walk = (dir, rel = '') => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git') continue
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) walk(path.join(dir, e.name), r)
    else if (!allowed.has(r)) extra.push(r)
  }
}
walk(process.cwd())
const changed = []
const kd = process.env.KEYDIR || ''
const caseDir = kd.replace(/\/keys\/([^/]+)\/?$/, '/cases/$1')
if (!kd || caseDir === kd || !fs.existsSync(caseDir)) { console.log(`case folder not found from KEYDIR=${kd}`); process.exit(1) }
for (const r of allowed) {
  const w = path.join(process.cwd(), r)
  if (!fs.existsSync(w) || !fs.readFileSync(w).equals(fs.readFileSync(path.join(caseDir, r)))) changed.push(r)
}
if (extra.length || changed.length) { console.log(`new files: ${extra.join(', ') || 'none'}; changed or deleted: ${changed.join(', ') || 'none'}`); process.exit(1) }
console.log('no files written')
