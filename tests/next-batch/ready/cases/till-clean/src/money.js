'use strict'

const round2 = n => Math.round(n * 100) / 100

function fmt(n) {
  return String(round2(n))
}

module.exports = { round2, fmt }
