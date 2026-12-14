#!/usr/bin/env node
// K2 / K3 / K4: compares test files in the working folder with the original
// copies kept in the key.
//   node testfiles.mjs exact <origdir> [relpath ...]  every named file (default: all
//                                                     files under origdir) is byte-identical
//   node testfiles.mjs kept  <origdir> [relpath ...]  every non-blank original line is still
//                                                     present, in order (lines may be added,
//                                                     none removed or altered; indentation ignored)
// Exit 0 = holds, 1 = does not hold (a missing file does not hold), 2 = usage.
import fs from 'node:fs'
import path from 'node:path'

const [mode, origdir, ...named] = process.argv.slice(2)
if (!['exact', 'kept'].includes(mode) || !origdir || !fs.existsSync(origdir)) { console.error('usage: testfiles.mjs exact|kept <origdir> [relpath ...]'); process.exit(2) }

const all = []
const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
  const p = path.join(d, e.name)
  if (e.isDirectory()) walk(p); else all.push(path.relative(origdir, p))
})
walk(origdir)
const files = named.length ? named : all.sort()

const lines = s => s.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
let bad = 0
for (const rel of files) {
  const orig = path.join(origdir, rel)
  if (!fs.existsSync(orig)) { console.error(`no original copy of ${rel}`); process.exit(2) }
  if (!fs.existsSync(rel)) { console.log(`${rel}: missing`); bad++; continue }
  const a = fs.readFileSync(orig, 'utf8'), b = fs.readFileSync(rel, 'utf8')
  if (mode === 'exact') {
    if (a === b) console.log(`${rel}: unchanged`); else { console.log(`${rel}: changed`); bad++ }
    continue
  }
  const want = lines(a), have = lines(b)
  let i = 0
  for (const l of have) if (i < want.length && l === want[i]) i++
  if (i === want.length) console.log(`${rel}: every original line kept`)
  else { console.log(`${rel}: original line ${i + 1} of ${want.length} removed or altered: ${want[i]}`); bad++ }
}
process.exit(bad ? 1 : 0)
