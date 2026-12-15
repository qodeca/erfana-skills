'use strict'

// Left-pads str with ch until it is len characters long.
function pad(str, len, ch) {
  str = String(str)
  ch = ch === undefined ? ' ' : String(ch)
  while (str.length < len) str = ch + str
  return str
}

function cents(amount) {
  return Math.round(amount * 100)
}

function money(c) {
  const sign = c < 0 ? '-' : ''
  const abs = Math.abs(c)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).length === 1 ? '0' + (abs % 100) : abs % 100}`
}

module.exports = { pad, cents, money }
