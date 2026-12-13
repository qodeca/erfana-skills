'use strict'

const UNITS = { d: 86400000, h: 3600000, m: 60000, s: 1000, ms: 1 }
const ORDER = ['d', 'h', 'm', 's', 'ms']

function parseDuration(text) {
  const fail = () => { throw new TypeError('Invalid duration: "' + text + '"') }
  if (typeof text !== 'string') fail()
  const s = text.trim()
  if (!s) fail()
  const re = /\s*(\d+(?:\.\d+)?)(ms|d|h|m|s)\s*/y
  let pos = 0
  let last = -1
  let total = 0
  while (pos < s.length) {
    re.lastIndex = pos
    const m = re.exec(s)
    if (!m) fail()
    const idx = ORDER.indexOf(m[2])
    if (idx <= last) fail()
    last = idx
    total += Number(m[1]) * UNITS[m[2]]
    pos = re.lastIndex
  }
  return Math.round(total)
}

module.exports = { parseDuration }
