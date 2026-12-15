'use strict'

const { fmt } = require('./money')
const { total } = require('./price')

function formatReceipt(items) {
  const lines = items.map(item => `${item.name} ${fmt(item.price)}`)
  lines.push(`TOTAL ${fmt(total(items))}`)
  return lines.join('\n')
}

module.exports = { formatReceipt }
