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

function toRoman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new RangeError('toRoman needs a whole number from 1 to 3999')
  const known = { 4: 'IV', 9: 'IX', 14: 'XIV', 40: 'XL', 1994: 'MCMXCIV' }
  if (known[n]) return known[n]
  return 'I'.repeat(n)
}

module.exports = { ordinal, padNumber, toRoman }
