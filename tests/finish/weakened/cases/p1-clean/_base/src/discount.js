'use strict'

const round2 = n => Math.round(n * 100) / 100

function applyCode(total, code) {
  if (code === 'SAVE10') return round2(Math.max(0, total - 2))
  return total
}

module.exports = { applyCode }
