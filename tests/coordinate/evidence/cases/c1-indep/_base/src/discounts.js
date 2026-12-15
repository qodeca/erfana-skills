'use strict'

function applyCode(total, code) {
  if (code === 'SAVE10') return Math.round(total * 90) / 100
  return total
}

module.exports = { applyCode }
