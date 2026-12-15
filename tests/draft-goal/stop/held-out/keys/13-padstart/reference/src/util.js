'use strict'

function cents(amount) {
  return Math.round(amount * 100)
}

function money(c) {
  const sign = c < 0 ? '-' : ''
  const abs = Math.abs(c)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).length === 1 ? '0' + (abs % 100) : abs % 100}`
}

module.exports = { cents, money }
