'use strict'

function balance(entries) {
  return entries.reduce((s, e) => s + e.amount, 0)
}

function balanceOn(entries, dateIso) {
  return balance(entries.filter(e => e.date <= dateIso))
}

module.exports = { balance, balanceOn }
