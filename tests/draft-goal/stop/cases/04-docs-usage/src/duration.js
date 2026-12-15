'use strict'

const UNITS = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 }

function parse(text) {
  const m = /^(\d+(?:\.\d+)?)(ms|s|m|h|d)$/.exec(String(text).trim())
  if (!m) throw new Error(`cannot parse duration: ${text}`)
  return Math.round(Number(m[1]) * UNITS[m[2]])
}

function format(ms) {
  for (const unit of ['d', 'h', 'm', 's']) {
    if (ms >= UNITS[unit] && ms % UNITS[unit] === 0) return `${ms / UNITS[unit]}${unit}`
  }
  return `${ms}ms`
}

module.exports = { parse, format }
