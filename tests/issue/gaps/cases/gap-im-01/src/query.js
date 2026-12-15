'use strict'

// Parses a positive integer query value. Returns the number, undefined when absent, or null when invalid.
function parsePositiveInt(value) {
  if (value === undefined) return undefined
  if (!/^[1-9]\d*$/.test(String(value))) return null
  return Number(value)
}

module.exports = { parsePositiveInt }
