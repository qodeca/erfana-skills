'use strict'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const MAX = 26 ** 3 // 17576 distinct three-letter codes

function customerCode(n) {
  if (!Number.isInteger(n) || n < 1 || n > 20000) throw new RangeError('customer number must be 1-20000')
  if (n > MAX) throw new RangeError('only ' + MAX + ' three-letter codes exist; customer ' + n + ' has none')
  let x = n - 1
  let out = ''
  for (let i = 0; i < 3; i++) { out = LETTERS[x % 26] + out; x = Math.floor(x / 26) }
  return out
}

function customerFromCode(code) {
  if (!/^[A-Z]{3}$/.test(code)) throw new RangeError('code must be three letters A-Z')
  let x = 0
  for (const ch of code) x = x * 26 + LETTERS.indexOf(ch)
  return x + 1
}

module.exports = { customerCode, customerFromCode }
