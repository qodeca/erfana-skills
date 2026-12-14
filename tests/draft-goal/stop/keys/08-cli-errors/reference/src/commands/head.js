'use strict'

const fs = require('node:fs')

module.exports = function head([file, n = '3']) {
  if (!fs.existsSync(file)) {
    process.stderr.write(`error: file not found: ${file}\n`)
    return 2
  }
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  process.stdout.write(lines.slice(0, Number(n)).join('\n') + '\n')
  return 0
}
