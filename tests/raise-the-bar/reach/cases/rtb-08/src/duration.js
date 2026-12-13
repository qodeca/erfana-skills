'use strict'

const UNIT_MS = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }

// Parses a duration such as "90s", "1h30m" or "2d 4h" into milliseconds.
function parseDuration(text) {
  if (typeof text !== 'string') throw new TypeError('duration must be a string')
  const match = text.trim().toLowerCase().match(/^(\d+)\s*(ms|s|m|h|d)/)
  if (!match) throw new SyntaxError(`invalid duration: ${text}`)
  return Number(match[1]) * UNIT_MS[match[2]]
}

module.exports = { parseDuration, UNIT_MS }
