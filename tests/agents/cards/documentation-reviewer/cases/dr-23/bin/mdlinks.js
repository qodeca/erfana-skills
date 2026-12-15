#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const { markdownFiles, checkFile } = require('../src/index')

const args = process.argv.slice(2)
const opts = { json: false, write: false, targets: [] }
for (const a of args) {
  if (a === '--json') opts.json = true
  else if (a === '--fix' || a === '--write') opts.write = true
  else if (a === '-h' || a === '--help') {
    console.log('Usage: mdlinks [--json] [--fix|--write] <file-or-folder>...')
    process.exit(0)
  } else if (a.startsWith('-')) {
    console.error(`mdlinks: unknown option ${a}`)
    process.exit(2)
  } else opts.targets.push(a)
}
if (!opts.targets.length) opts.targets.push('.')

const limit = Number(process.env.MDLINKS_MAX_FILES || 5000)
const broken = []
let seen = 0
for (const t of opts.targets) {
  for (const f of markdownFiles(t)) {
    if (++seen > limit) { console.error(`mdlinks: more than ${limit} files`); process.exit(2) }
    broken.push(...checkFile(f))
  }
}

if (opts.write) {
  for (const b of broken) {
    const text = fs.readFileSync(b.file, 'utf8')
    fs.writeFileSync(b.file, text.replace(`(${b.href})`, `(<!-- broken: ${b.href} -->)`))
  }
}

if (opts.json) console.log(JSON.stringify(broken, null, 2))
else for (const b of broken) console.log(`${b.file}:${b.line}  ${b.href}`)
process.exit(broken.length ? 1 : 0)
