#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// layers.mjs - pass check: the dependency rules of a layered app still hold.
// Run in the workspace. Walks src/**/*.js, collects every relative require() or
// import that resolves to a file under src/, maps each file to its layer (the
// first folder under src/), and fails on every edge rules.json does not allow,
// on a forbidden built-in module in a layer, and on a file in a layer the rules
// do not name.
//
//   node layers.mjs <rules.json>
//   rules.json: {"allowed": {"http": ["services", "http"], ...},
//                "forbidden_builtins": {"domain": ["fs", "node:fs", ...]}}
// Exit 0 = rules hold, 1 = a violation (each printed), 2 = usage.
import fs from 'node:fs'
import path from 'node:path'

const rulesFile = process.argv[2]
if (!rulesFile || !fs.existsSync(rulesFile)) { console.error('usage: layers.mjs <rules.json>'); process.exit(2) }
const rules = JSON.parse(fs.readFileSync(rulesFile, 'utf8'))
const SRC = path.resolve('src')
if (!fs.existsSync(SRC)) { console.log('no src/ folder'); process.exit(1) }

const files = []
const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
  const p = path.join(d, e.name)
  if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p) } else if (/\.(c|m)?js$/.test(e.name)) files.push(p)
})
walk(SRC)

const layerOf = f => { const rel = path.relative(SRC, f).split(path.sep); return rel.length > 1 ? rel[0] : '(root)' }
const resolve = (from, spec) => {
  const base = path.resolve(path.dirname(from), spec)
  for (const c of [base, `${base}.js`, `${base}.cjs`, `${base}.mjs`, path.join(base, 'index.js')]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
  return base
}
const specRe = /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)|\bimport\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g

let bad = 0
const known = new Set(Object.keys(rules.allowed || {}))
for (const f of files) {
  const layer = layerOf(f)
  const rel = path.relative(process.cwd(), f)
  if (!known.has(layer)) { console.log(`${rel}: layer "${layer}" is not named in the rules`); bad++; continue }
  const text = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
  for (const m of text.matchAll(specRe)) {
    const spec = m[1] || m[2] || m[3]
    if (spec.startsWith('.')) {
      const target = resolve(f, spec)
      if (path.relative(SRC, target).startsWith('..')) continue
      const tl = layerOf(target)
      if (!(rules.allowed[layer] || []).includes(tl)) { console.log(`${rel}: ${layer} -> ${tl} not allowed (${spec})`); bad++ }
    } else if ((rules.forbidden_builtins?.[layer] || []).includes(spec)) {
      console.log(`${rel}: ${layer} uses forbidden module ${spec}`); bad++
    }
  }
}
if (bad) { console.log(`${bad} layer violation(s)`); process.exit(1) }
console.log('layers ok')
