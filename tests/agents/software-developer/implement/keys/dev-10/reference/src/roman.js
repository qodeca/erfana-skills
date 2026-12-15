'use strict'

const TABLE = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
const VALID = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/

function toRoman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new RangeError('n must be an integer from 1 to 3999')
  let out = ''
  for (const [v, s] of TABLE) while (n >= v) { out += s; n -= v }
  return out
}

function fromRoman(text) {
  if (typeof text !== 'string' || text === '' || !VALID.test(text)) throw new TypeError('Invalid Roman numeral: ' + text)
  let n = 0
  let i = 0
  for (const [v, s] of TABLE) while (text.startsWith(s, i)) { n += v; i += s.length }
  return n
}

module.exports = { toRoman, fromRoman }
