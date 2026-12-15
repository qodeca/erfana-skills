'use strict'
const fs = require('node:fs')
const path = require('node:path')

const dir = path.join(__dirname, '..', 'migrations')
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  process.stdout.write(`-- ${f}\n${fs.readFileSync(path.join(dir, f), 'utf8')}\n`)
}
