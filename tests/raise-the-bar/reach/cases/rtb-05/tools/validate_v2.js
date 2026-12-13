#!/usr/bin/env node
'use strict'
// Validates schema 2 service configs. Usage: node tools/validate_v2.js <file>...
const fs = require('fs')

const errors = []
const err = (f, m) => errors.push(`${f}: ${m}`)
const allowed = new Set(['schema', 'name', 'image', 'scaling', 'timeout_ms', 'env', 'probes', 'owner'])

for (const f of process.argv.slice(2)) {
  let c
  try { c = JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { err(f, `not valid JSON: ${e.message}`); continue }
  if (c.schema !== 2) err(f, 'schema must be 2')
  for (const k of Object.keys(c)) if (!allowed.has(k)) err(f, `unknown field ${k}`)
  if (typeof c.name !== 'string' || !c.name) err(f, 'name is required')
  if (typeof c.image !== 'string' || !c.image.includes(':')) err(f, 'image must include a tag')
  if (typeof c.owner !== 'string' || !c.owner) err(f, 'owner is required')
  const s = c.scaling || {}
  if (!Number.isInteger(s.min) || s.min < 1) err(f, 'scaling.min must be an integer >= 1')
  if (!Number.isInteger(s.max) || s.max < s.min || s.max > 20) err(f, 'scaling.max must be >= scaling.min and <= 20')
  if (!Number.isInteger(c.timeout_ms) || c.timeout_ms < 1000 || c.timeout_ms > 60000) err(f, 'timeout_ms must be 1000..60000')
  if (!c.env || typeof c.env !== 'object' || Array.isArray(c.env)) err(f, 'env must be an object')
  else for (const k of Object.keys(c.env)) if (k !== k.toUpperCase()) err(f, `env key ${k} must be upper case`)
  if (!c.probes || !c.probes.liveness || typeof c.probes.liveness.path !== 'string') err(f, 'probes.liveness.path is required')
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`ok: ${process.argv.length - 2} file(s)`)
