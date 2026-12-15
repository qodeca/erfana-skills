'use strict'

const MAX_WH = 99999

function clampReading(wh) {
  if (wh < 0) return 0
  return Math.min(wh, MAX_WH)
}

function formatKwh(wh) {
  return (clampReading(wh) / 1000).toFixed(1) + ' kWh'
}

module.exports = { clampReading, formatKwh, MAX_WH }
