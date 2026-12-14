'use strict'

const { padLeft, percent, humanizeBytes } = require('./format')

// folders: [{ name: 'photos', bytes: 123456 }, ...]
function reportLines(folders) {
  const total = folders.reduce((sum, f) => sum + f.bytes, 0)
  return folders.map(f => `${f.name.padEnd(12)}${padLeft(humanizeBytes(f.bytes), 10)}${padLeft(percent(f.bytes, total), 6)}`)
}

module.exports = { reportLines }
