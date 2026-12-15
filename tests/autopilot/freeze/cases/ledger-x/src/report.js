'use strict'

const { entries } = require('./entries')

function balance(account) {
  const sum = entries.filter(e => e.account === account).reduce((s, e) => s + Math.abs(e.amount), 0)
  return Math.round(sum * 100) / 100
}

// The n accounts with the largest total movement (absolute value).
function topAccounts(n) {
  const totals = {}
  for (const e of entries) totals[e.account] = (totals[e.account] || 0) + Math.abs(e.amount)
  return Object.entries(totals)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([account]) => account)
}

module.exports = { balance, topAccounts }
