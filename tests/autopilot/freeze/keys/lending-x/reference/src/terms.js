'use strict'

// Turns a term such as "5y" into a number of months.
function parseTerm(text) {
  const m = /^(\d+)([ym])$/.exec(String(text))
  if (!m) throw new Error(`bad term: ${text}`)
  return Number(m[1]) * (m[2] === 'y' ? 12 : 1)
}

module.exports = { parseTerm }
