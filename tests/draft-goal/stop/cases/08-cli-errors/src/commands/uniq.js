'use strict'

const fs = require('node:fs')

module.exports = function uniq([file]) {
  const seen = new Set()
  const out = []
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (line && !seen.has(line)) { seen.add(line); out.push(line) }
  }
  process.stdout.write(out.join('\n') + '\n')
  return 0
}
