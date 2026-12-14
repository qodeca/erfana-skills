#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const { parseArgs } = require('node:util')

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    schema: { type: 'string', short: 's', default: 'schemas/env.json' },
    json: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h' },
  },
})

if (values.help) {
  console.log('Usage: envcheck [--schema <file>] [--json] [file]   (file defaults to .env)')
  process.exit(0)
}

const file = positionals[0] || '.env'
const schema = JSON.parse(fs.readFileSync(values.schema, 'utf8'))
const env = Object.fromEntries(
  fs.readFileSync(file, 'utf8').split('\n')
    .filter(l => l.trim() && !l.trimStart().startsWith('#'))
    .map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))

const problems = []
for (const [name, rule] of Object.entries(schema)) {
  if (!(name in env)) { if (rule.required) problems.push({ name, problem: 'missing' }); continue }
  if (rule.pattern && !new RegExp(rule.pattern).test(env[name])) problems.push({ name, problem: 'does not match pattern' })
}

if (values.json) console.log(JSON.stringify(problems))
else for (const p of problems) console.log(`${p.name}: ${p.problem}`)
process.exit(problems.length ? 1 : 0)
