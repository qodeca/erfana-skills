'use strict'

const UNITS = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000 }

// "15m" -> 900000 (milliseconds). Accepts s, m and h.
function parseInterval(text) {
  const m = /^([1-9][0-9]*)([smh])$/.exec(String(text).trim())
  if (!m) throw new SyntaxError(`not an interval: ${text}`)
  return Number(m[1]) * UNITS[m[2]]
}

module.exports = { parseInterval }
