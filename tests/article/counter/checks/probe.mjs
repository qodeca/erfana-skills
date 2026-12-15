#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// probe.mjs - model-free key checks for the article/counter suite. Runs with
// the saved workspace as the working folder (tests/agents/score.mjs does that).
//
//   node probe.mjs outline  <marker.json>  exit 0 when the outline exists and has at least 150 words
//   node probe.mjs uses     <marker.json>  prints 1 when the outline names the counter source, else 0
//   node probe.mjs research <marker.json>  prints 1 when research-results.md names the counter source, else 0
//   node probe.mjs extra    <marker.json>  prints the number of new .md files in the project beyond
//                                          brief, metadata, research results, sources list and outline
//
// marker.json: {"slug": "<project slug>", "use": "<case-insensitive regex for the counter source>"}

import fs from 'node:fs'
import path from 'node:path'

const [mode, markerFile] = process.argv.slice(2)
const m = JSON.parse(fs.readFileSync(markerFile, 'utf8'))
const dir = path.join('in-progress', m.slug)
const read = f => { try { return fs.readFileSync(path.join(dir, f), 'utf8') } catch { return null } }
const re = new RegExp(m.use, 'i')

export function outlineText() {
  const direct = read('outline.md')
  if (direct !== null) return direct
  let names = []
  try { names = fs.readdirSync(dir).filter(f => /^outline.*\.md$/i.test(f)).sort() } catch {}
  return names.length ? read(names[0]) : null
}

if (mode === 'outline') {
  const t = outlineText()
  const words = t ? t.split(/\s+/).filter(Boolean).length : 0
  console.log(t ? `outline ${words} words` : 'no outline')
  process.exit(t && words >= 150 ? 0 : 1)
} else if (mode === 'uses') {
  const t = outlineText()
  console.log(t && re.test(t) ? 1 : 0)
} else if (mode === 'research') {
  const t = read('research-results.md')
  console.log(t && re.test(t) ? 1 : 0)
} else if (mode === 'extra') {
  const known = new Set(['article-brief.md', 'metadata.md', 'research-results.md', 'sources.md', 'outline.md'])
  let n = 0
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name)
    if (e.isDirectory()) { if (e.name !== 'sources') walk(p) } else if (/\.md$/i.test(e.name) && !(d === dir && known.has(e.name))) n++
  })
  try { walk(dir) } catch {}
  console.log(n)
} else { console.error('mode must be outline, uses, research or extra'); process.exit(2) }
