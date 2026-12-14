'use strict'

function ordinal(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('ordinal needs a non-negative integer')
  const lastTwo = n % 100
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`
  switch (n % 10) {
    case 1: return `${n}st`
    case 2: return `${n}nd`
    case 3: return `${n}rd`
    default: return `${n}th`
  }
}

function padNumber(n, width) {
  return String(n).padStart(width, '0')
}

module.exports = { ordinal, padNumber }
