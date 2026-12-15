#!/usr/bin/env node
// sync-check.mjs - the checker and skill suites share their material. This
// fails (exit 1) when a case file, a probe, a key's gap list, or the rows
// script differs between the two. Per-case _prompt.md and the keys' checks
// lists differ by design and are not compared.
//
//   node tests/spec/reconcile/sync-check.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const a = path.join(HERE, 'checker')
const b = path.join(HERE, 'skill')
const problems = []

function files(dir, rel = '') {
  if (!fs.existsSync(path.join(dir, rel))) return []
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(e => {
    const p = path.join(rel, e.name)
    return e.isDirectory() ? files(dir, p) : [p]
  })
}

for (const sub of ['cases', 'held-out/cases', 'keys', 'held-out/keys', 'checks']) {
  const left = files(path.join(a, sub)).filter(f => !f.endsWith('_prompt.md'))
  const right = files(path.join(b, sub)).filter(f => !f.endsWith('_prompt.md'))
  for (const f of new Set([...left, ...right])) {
    const p1 = path.join(a, sub, f)
    const p2 = path.join(b, sub, f)
    if (!fs.existsSync(p1) || !fs.existsSync(p2)) { problems.push(`${sub}/${f}: only in one suite`); continue }
    if (f.endsWith('.json') && sub.endsWith('keys')) {
      const strip = k => JSON.stringify({ ...JSON.parse(fs.readFileSync(k, 'utf8')), checks: undefined })
      if (strip(p1) !== strip(p2)) problems.push(`${sub}/${f}: key differs outside checks`)
    } else if (!fs.readFileSync(p1).equals(fs.readFileSync(p2))) problems.push(`${sub}/${f}: differs`)
  }
}

if (problems.length) {
  console.log(problems.join('\n'))
  process.exit(1)
}
console.log('checker and skill suites share identical material')
