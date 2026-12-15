'use strict'

function balance(entries) {
  return entries.reduce((s, e) => s + e.amount, 0)
}

module.exports = { balance }
