'use strict'
const { formatMoney } = require('../lib/money')

function statementRow(entry) {
  return `${entry.date}  ${entry.text.padEnd(30)} ${formatMoney(entry.cents).padStart(16)}`
}

module.exports = { statementRow }
