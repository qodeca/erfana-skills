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

const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]

function toRoman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new RangeError('toRoman needs a whole number from 1 to 3999')
  let out = ''
  for (const [value, letters] of ROMAN) {
    while (n >= value) { out += letters; n -= value }
  }
  return out
}

module.exports = { ordinal, padNumber, toRoman }
