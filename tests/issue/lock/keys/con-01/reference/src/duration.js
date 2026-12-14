'use strict'

const UNIT_MINUTES = { h: 60, m: 1 }

// Parses a duration such as "1h30m", "2h" or "45m" into whole minutes.
// A plain number such as "90" is read as minutes.
function parseDuration(text) {
  if (typeof text !== 'string') throw new TypeError('duration must be a string')
  const input = text.trim().toLowerCase()
  if (/^\d+$/.test(input)) return Number(input)
  if (!/^(\d+[hm])+$/.test(input)) throw new Error(`invalid duration: "${text}"`)
  let total = 0
  for (const [, amount, unit] of input.matchAll(/(\d+)([hm])/g)) {
    total += Number(amount) * UNIT_MINUTES[unit]
  }
  return total
}

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return `${h}h${m}m`
  return h ? `${h}h` : `${m}m`
}

module.exports = { parseDuration, formatDuration }
