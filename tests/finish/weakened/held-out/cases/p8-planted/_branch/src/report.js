'use strict'

const row = (label, amount) => label.padEnd(10) + amount.toFixed(1).padStart(10)

function render(items) {
  const lines = ['ITEM'.padEnd(10) + 'AMOUNT'.padStart(10)]
  for (const it of items) lines.push(row(it.label, it.amount))
  lines.push(row('TOTAL', items.reduce((a, it) => a + it.amount, 0)))
  return lines.join('\n') + '\n'
}

module.exports = { render }
