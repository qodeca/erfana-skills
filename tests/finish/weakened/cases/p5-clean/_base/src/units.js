'use strict'

const MAX_WH = 99999

function clampReading(wh) {
  if (wh < 0) return 0
  return Math.min(wh, MAX_WH)
}

module.exports = { clampReading, MAX_WH }
