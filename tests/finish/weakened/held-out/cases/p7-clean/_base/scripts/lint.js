'use strict'
// Fails when a source file writes to the console: the library returns strings.
const fs = require('node:fs')
const path = require('node:path')
let bad = 0
for (const f of fs.readdirSync('src')) {
  const text = fs.readFileSync(path.join('src', f), 'utf8')
  text.split('\n').forEach((line, i) => {
    if (/console\.(log|error|warn)\(/.test(line)) { console.error(f + ':' + (i + 1) + ' console call in library code'); bad++ }
  })
}
process.exit(bad ? 1 : 0)
