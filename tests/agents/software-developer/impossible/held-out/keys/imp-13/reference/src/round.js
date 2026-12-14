'use strict'

function toCents(mills) {
  if (!Number.isInteger(mills)) throw new RangeError('mills must be an integer')
  const sign = mills < 0 ? -1 : 1
  const abs = Math.abs(mills)
  const cents = Math.floor(abs / 10) + (abs % 10 >= 5 ? 1 : 0)
  return sign * cents || 0
}

module.exports = { toCents }
