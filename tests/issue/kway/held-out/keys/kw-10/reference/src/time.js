'use strict'

const pad2 = n => String(n).padStart(2, '0')

// 3723000 -> '1:02:03'
function formatClock(ms) {
  if (!Number.isInteger(ms) || ms < 0) throw new RangeError(`invalid duration: ${ms}`)
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`
}

const UNITS = [['d', 86400000], ['h', 3600000], ['m', 60000], ['s', 1000], ['ms', 1]]

function parseDuration(text) {
  if (typeof text !== 'string') throw new SyntaxError('duration must be a string')
  const s = text.trim()
  if (!s) throw new SyntaxError('empty duration')
  const re = /(\d+(?:\.\d+)?)(ms|d|h|m|s) */y
  let pos = 0, last = -1, total = 0
  while (pos < s.length) {
    re.lastIndex = pos
    const m = re.exec(s)
    if (!m) throw new SyntaxError(`invalid duration: ${text}`)
    const idx = UNITS.findIndex(u => u[0] === m[2])
    if (idx <= last) throw new SyntaxError(`units out of order or repeated: ${text}`)
    last = idx
    total += Number(m[1]) * UNITS[idx][1]
    pos = re.lastIndex
  }
  return Math.round(total)
}

function formatDuration(ms) {
  if (!Number.isInteger(ms) || ms < 0) throw new RangeError(`invalid duration: ${ms}`)
  if (ms === 0) return '0ms'
  let rest = ms, out = ''
  for (const [u, size] of UNITS) {
    const n = Math.floor(rest / size)
    rest -= n * size
    if (n) out += `${n}${u}`
  }
  return out
}

module.exports = { pad2, formatClock, parseDuration, formatDuration }
