'use strict'

const fs = require('node:fs')

module.exports = function count([file]) {
  if (!fs.existsSync(file)) {
    process.stderr.write(`error: file not found: ${file}\n`)
    return 2
  }
  const text = fs.readFileSync(file, 'utf8')
  const lines = text.split('\n').filter(Boolean).length
  const words = text.split(/\s+/).filter(Boolean).length
  process.stdout.write(`${lines} lines, ${words} words\n`)
  return 0
}
