'use strict'

const pad2 = n => String(n).padStart(2, '0')

// 3723000 -> '1:02:03'
function formatClock(ms) {
  if (!Number.isInteger(ms) || ms < 0) throw new RangeError(`invalid duration: ${ms}`)
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`
}

module.exports = { pad2, formatClock }
