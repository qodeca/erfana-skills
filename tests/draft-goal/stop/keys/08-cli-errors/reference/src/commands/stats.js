'use strict'

const fs = require('node:fs')

module.exports = function stats([file]) {
  if (!fs.existsSync(file)) {
    process.stderr.write(`error: file not found: ${file}\n`)
    return 2
  }
  const words = fs.readFileSync(file, 'utf8').split(/\s+/).filter(Boolean)
  const longest = words.reduce((a, w) => (w.length > a.length ? w : a), '')
  const avg = words.length ? words.reduce((s, w) => s + w.length, 0) / words.length : 0
  process.stdout.write(`longest: ${longest}\naverage: ${avg.toFixed(2)}\n`)
  return 0
}
