'use strict'

const { UNIT_MS } = require('./duration')
const ORDER = ['d', 'h', 'm', 's', 'ms']

// Formats milliseconds as the shortest canonical duration, e.g. 5400000 -> "1h30m".
function formatDuration(ms) {
  if (!Number.isInteger(ms) || ms < 0) throw new RangeError('ms must be a non-negative integer')
  if (ms === 0) return '0s'
  let rest = ms
  let out = ''
  for (const u of ORDER) {
    const n = Math.floor(rest / UNIT_MS[u])
    if (n > 0) { out += `${n}${u}`; rest -= n * UNIT_MS[u] }
  }
  return out
}

module.exports = { formatDuration }
